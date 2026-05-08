"""
users/views.py
"""

from rest_framework import generics, permissions, status, filters
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.views import APIView
from django_filters.rest_framework import DjangoFilterBackend

from .models import User, FreelanceProfile, ClientProfile, Skill
from .serializers import (
    RegisterSerializer, UserSerializer,
    FreelanceProfileSerializer, ClientProfileSerializer,
    SkillSerializer, ChangePasswordSerializer,
)
from .permissions import IsOwnerOrReadOnly

# ─── AUTHENTIFICATION ──────────────────────────────────────────

class RegisterView(generics.CreateAPIView):
    """
    POST /api/users/register/
    Inscription d'un nouvel utilisateur (client ou freelance)
    """
    queryset         = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(
            {
                'message': 'Compte créé avec succès. Vérifiez votre email.',
                'user': UserSerializer(user).data
            },
            status=status.HTTP_201_CREATED
        )

class MeView(generics.RetrieveUpdateAPIView):
    """
    GET  /api/users/me/  → profil de l'utilisateur connecté
    PUT  /api/users/me/  → mettre à jour ses infos
    """
    serializer_class   = UserSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user


class ChangePasswordView(APIView):
    """
    POST /api/users/change-password/
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        request.user.set_password(serializer.validated_data['new_password'])
        request.user.save()
        return Response({'message': 'Mot de passe modifié avec succès.'})

# ─── FREELANCES ────────────────────────────────────────────────

class FreelanceListView(generics.ListAPIView):
    """
    GET /api/users/freelances/
    Liste de tous les freelances avec filtres et recherche
    Query params: ?skills=React,Django&city=Tunis&availability=true&ordering=hourly_rate
    """
    serializer_class   = FreelanceProfileSerializer
    permission_classes = [permissions.AllowAny]
    filter_backends    = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields   = ['city', 'availability']
    search_fields      = ['user__first_name', 'user__last_name', 'title', 'skills__name']
    ordering_fields    = ['hourly_rate', 'average_rating', 'total_jobs_done']
    ordering           = ['-average_rating']

    def get_queryset(self):
        qs = FreelanceProfile.objects.select_related('user').prefetch_related('skills')

        # Filtre par compétences
        skills = self.request.query_params.get('skills')
        if skills:
            skill_list = [s.strip() for s in skills.split(',')]
            qs = qs.filter(skills__name__in=skill_list).distinct()

        # Filtre par tarif max
        max_rate = self.request.query_params.get('max_rate')
        if max_rate:
            qs = qs.filter(hourly_rate__lte=max_rate)

        # Filtre par note min
        min_rating = self.request.query_params.get('min_rating')
        if min_rating:
            qs = qs.filter(average_rating__gte=min_rating)

        return qs

class FreelanceDetailView(generics.RetrieveUpdateAPIView):
    """
    GET /api/users/freelances/<id>/
    PUT /api/users/freelances/<id>/  (propriétaire seulement)
    """
    queryset           = FreelanceProfile.objects.select_related('user').prefetch_related('skills')
    serializer_class   = FreelanceProfileSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsOwnerOrReadOnly]

    def get_permissions(self):
        if self.request.method in ['PUT', 'PATCH']:
            return [permissions.IsAuthenticated(), IsOwnerOrReadOnly()]
        return [permissions.AllowAny()]

# ─── CLIENTS ───────────────────────────────────────────────────

class ClientDetailView(generics.RetrieveUpdateAPIView):
    """
    GET /api/users/clients/<id>/
    """
    queryset           = ClientProfile.objects.select_related('user')
    serializer_class   = ClientProfileSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]


# ─── COMPÉTENCES ───────────────────────────────────────────────

class SkillListView(generics.ListAPIView):
    """
    GET /api/users/skills/
    Liste de toutes les compétences disponibles
    """
    queryset           = Skill.objects.all()
    serializer_class   = SkillSerializer
    permission_classes = [permissions.AllowAny]
    filter_backends    = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields   = ['category']
    search_fields      = ['name']

# ─── STATS ─────────────────────────────────────────────────────
@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def platform_stats(request):
    """
    GET /api/users/stats/
    Statistiques générales de la plateforme
    """
    from jobs.models import Job
    from applications.models import Application

    return Response({
        'total_freelances': FreelanceProfile.objects.filter(user__is_active=True).count(),
        'total_clients':    ClientProfile.objects.filter(user__is_active=True).count(),
        'total_jobs':       Job.objects.filter(status=Job.Status.OPEN).count(),
        'total_completed':  Job.objects.filter(status=Job.Status.COMPLETED).count(),
    })