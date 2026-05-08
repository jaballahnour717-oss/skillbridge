"""
payments/views.py
"""

from rest_framework import generics, permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.utils import timezone

from .models import Payment
from .serializers import PaymentSerializer
from jobs.models import Job
from users.permissions import IsClient


class PaymentCreateView(generics.CreateAPIView):
    """
    POST /api/payments/
    Client initie un paiement pour une mission
    """
    serializer_class   = PaymentSerializer
    permission_classes = [permissions.IsAuthenticated, IsClient]

    def perform_create(self, serializer):
        job = serializer.validated_data['job']
        serializer.save(
            client=self.request.user,
            freelance=job.assigned_freelance,
            paid_at=timezone.now(),
            status=Payment.Status.HELD,
        )


class MyPaymentsView(generics.ListAPIView):
    """
    GET /api/payments/mine/
    Historique des paiements de l'utilisateur connecté
    """
    serializer_class   = PaymentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'client':
            return Payment.objects.filter(client=user).select_related('job', 'freelance')
        return Payment.objects.filter(freelance=user).select_related('job', 'client')


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated, IsClient])
def release_payment(request, pk):
    """
    POST /api/payments/<id>/release/
    Client libère le paiement après validation de la livraison
    """
    payment = get_object_or_404(Payment, pk=pk, client=request.user)
    if payment.status != Payment.Status.HELD:
        return Response({'error': 'Ce paiement ne peut pas être libéré.'}, status=400)
    payment.release()
    return Response({
        'message': f'Paiement de {payment.freelance_amount} DT libéré vers {payment.freelance.get_full_name()}.',
        'payment': PaymentSerializer(payment).data,
    })