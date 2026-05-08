"""
payments/models.py — Système de paiement sécurisé (Escrow)
"""

from django.db import models
import uuid


class Payment(models.Model):
    """
    Paiement sécurisé type escrow :
    Le client paie → argent bloqué → libéré au freelance à la livraison
    """
    class Status(models.TextChoices):
        PENDING   = 'pending',   'En attente'
        HELD      = 'held',      'En séquestre'
        RELEASED  = 'released',  'Libéré'
        REFUNDED  = 'refunded',  'Remboursé'
        DISPUTED  = 'disputed',  'En litige'

    class Method(models.TextChoices):
        FLOUCI    = 'flouci',    'Flouci'
        VIREMENT  = 'virement',  'Virement bancaire'
        CARTE     = 'carte',     'Carte bancaire'

    reference = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)

    job       = models.OneToOneField('jobs.Job', on_delete=models.CASCADE, related_name='payment')
    client    = models.ForeignKey('users.User', on_delete=models.CASCADE, related_name='payments_sent')
    freelance = models.ForeignKey('users.User', on_delete=models.CASCADE, related_name='payments_received')

    amount          = models.DecimalField(max_digits=10, decimal_places=2, verbose_name='Montant (DT)')
    platform_fee    = models.DecimalField(max_digits=10, decimal_places=2, verbose_name='Commission plateforme (DT)')
    freelance_amount = models.DecimalField(max_digits=10, decimal_places=2, verbose_name='Montant net freelance (DT)')

    method = models.CharField(max_length=10, choices=Method.choices, default=Method.FLOUCI)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PENDING)

    # Timestamps
    paid_at     = models.DateTimeField(null=True, blank=True)
    released_at = models.DateTimeField(null=True, blank=True)
    created_at  = models.DateTimeField(auto_now_add=True)

    # Référence externe (Flouci, banque, etc.)
    external_ref = models.CharField(max_length=200, blank=True)

    PLATFORM_FEE_PERCENT = 8  # 8% de commission

    class Meta:
        verbose_name        = 'Paiement'
        verbose_name_plural = 'Paiements'
        ordering            = ['-created_at']

    def __str__(self):
        return f"Paiement {self.reference} — {self.amount} DT [{self.status}]"

    def save(self, *args, **kwargs):
        # Calculer automatiquement la commission et le montant net
        if not self.platform_fee:
            fee = self.amount * self.PLATFORM_FEE_PERCENT / 100
            self.platform_fee     = round(fee, 2)
            self.freelance_amount = round(self.amount - fee, 2)
        super().save(*args, **kwargs)

    def release(self):
        """Libérer le paiement vers le freelance"""
        from django.utils import timezone
        self.status      = self.Status.RELEASED
        self.released_at = timezone.now()
        self.save()

        # Mettre à jour les stats du freelance
        profile = self.freelance.freelance_profile
        profile.total_jobs_done += 1
        profile.save(update_fields=['total_jobs_done'])

        # Mettre à jour les stats du client
        client_profile = self.client.client_profile
        client_profile.total_spent += self.amount
        client_profile.save(update_fields=['total_spent'])