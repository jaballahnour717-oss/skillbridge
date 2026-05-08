"""
jobs/views.py
"""

from rest_framework import generics, permissions, status, filters
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from django.shortcuts import get_object_or_404

from .models import Job
from .serializers import JobListSerializer, JobDetailSerializer, JobCreateSerializer
from users.permissions import IsClient


class JobListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/jobs/          → liste de toutes les missions ouvertes
    POST /api/jobs/          → créer une nouvelle mission (clients seulement)

    Filtres disponibles:
      ?category=dev
      ?status=open
      ?is_urgent=true
      ?search=django
      ?ordering=-created_at
      ?min_budget=500
      ?max_budget=2000
    """
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]
    filter_backends    = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields   = ['category', 'status', 'job_type', 'level', 'is_urgent']
    search_fields      = ['title', 'description', 'skills_required__name']
    ordering_fields    = ['created_at', 'budget_min', 'application_count']
    ordering           = ['-created_at']

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return JobCreateSerializer
        return JobListSerializer

    def get_queryset(self):
        qs = Job.objects.select_related('client').prefetch_related('skills_required')

        # Par défaut, n'afficher que les missions ouvertes
        if not self.request.query_params.get('status'):
            qs = qs.filter(status=Job.Status.OPEN)

        # Filtre budget
        min_b = self.request.query_params.get('min_budget')
        max_b = self.request.query_params.get('max_budget')
        if min_b:
            qs = qs.filter(budget_min__gte=min_b)
        if max_b:
            qs = qs.filter(budget_min__lte=max_b)

        # Filtre par compétence
        skill = self.request.query_params.get('skill')
        if skill:
            qs = qs.filter(skills_required__name__icontains=skill).distinct()

        return qs

    def get_permissions(self):
        if self.request.method == 'POST':
            return [permissions.IsAuthenticated(), IsClient()]
        return [permissions.AllowAny()]

    def perform_create(self, serializer):
        serializer.save(client=self.request.user)


class JobDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET    /api/jobs/<id>/   → détail d'une mission
    PUT    /api/jobs/<id>/   → modifier (client propriétaire)
    DELETE /api/jobs/<id>/   → supprimer (client propriétaire)
    """
    queryset = Job.objects.select_related('client', 'assigned_freelance').prefetch_related('skills_required')
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_serializer_class(self):
        if self.request.method in ['PUT', 'PATCH']:
            return JobCreateSerializer
        return JobDetailSerializer

    def check_object_permissions(self, request, obj):
        super().check_object_permissions(request, obj)
        if request.method not in ['GET', 'HEAD', 'OPTIONS']:
            if obj.client != request.user:
                from rest_framework.exceptions import PermissionDenied
                raise PermissionDenied("Vous n'êtes pas le propriétaire de cette mission.")


class MyJobsView(generics.ListAPIView):
    """
    GET /api/jobs/my-jobs/
    Missions du client connecté
    """
    serializer_class   = JobListSerializer
    permission_classes = [permissions.IsAuthenticated, IsClient]

    def get_queryset(self):
        return Job.objects.filter(client=self.request.user).prefetch_related('skills_required')


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def close_job(request, pk):
    """
    POST /api/jobs/<id>/close/
    Marquer une mission comme terminée
    """
    job = get_object_or_404(Job, pk=pk, client=request.user)
    if job.status != Job.Status.IN_PROGRESS:
        return Response({'error': 'Seules les missions en cours peuvent être clôturées.'}, status=400)
    job.status = Job.Status.COMPLETED
    job.save()
    return Response({'message': 'Mission marquée comme terminée.'})