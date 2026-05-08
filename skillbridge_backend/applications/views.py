"""
applications/views.py
"""

from rest_framework import generics, permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from django.shortcuts import get_object_or_404

from .models import Application
from .serializers import ApplicationSerializer
from users.permissions import IsFreelance, IsClient


class ApplicationCreateView(generics.CreateAPIView):
    """
    POST /api/applications/
    Un freelance postule à une mission
    """
    serializer_class   = ApplicationSerializer
    permission_classes = [permissions.IsAuthenticated, IsFreelance]


class MyApplicationsView(generics.ListAPIView):
    """
    GET /api/applications/mine/
    Toutes mes candidatures (freelance)
    """
    serializer_class   = ApplicationSerializer
    permission_classes = [permissions.IsAuthenticated, IsFreelance]

    def get_queryset(self):
        return Application.objects.filter(
            freelance=self.request.user
        ).select_related('job', 'job__client')


class JobApplicationsView(generics.ListAPIView):
    """
    GET /api/applications/job/<job_id>/
    Toutes les candidatures pour une mission (client propriétaire)
    """
    serializer_class   = ApplicationSerializer
    permission_classes = [permissions.IsAuthenticated, IsClient]

    def get_queryset(self):
        job_id = self.kwargs['job_id']
        # Vérifier que le client est le propriétaire de la mission
        return Application.objects.filter(
            job_id=job_id,
            job__client=self.request.user
        ).select_related('freelance', 'freelance__freelance_profile')


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated, IsClient])
def accept_application(request, pk):
    """
    POST /api/applications/<id>/accept/
    Client accepte une candidature → démarre la mission
    """
    application = get_object_or_404(Application, pk=pk, job__client=request.user)
    if application.status != Application.Status.PENDING:
        return Response({'error': 'Cette candidature ne peut plus être acceptée.'}, status=400)
    application.accept()
    return Response({'message': f'Candidature de {application.freelance.get_full_name()} acceptée. Mission démarrée !'})


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated, IsFreelance])
def withdraw_application(request, pk):
    """
    POST /api/applications/<id>/withdraw/
    Freelance retire sa candidature
    """
    application = get_object_or_404(Application, pk=pk, freelance=request.user)
    if application.status != Application.Status.PENDING:
        return Response({'error': 'Impossible de retirer une candidature déjà traitée.'}, status=400)
    application.status = Application.Status.WITHDRAWN
    application.save()
    return Response({'message': 'Candidature retirée.'})