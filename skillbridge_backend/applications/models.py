"""
applications/models.py — Candidatures aux missions
"""

from django.db import models
from django.core.validators import MinValueValidator


class Application(models.Model):
    """
    Candidature d'un freelance à une mission
    """
    class Status(models.TextChoices):
        PENDING  = 'pending',  'En attente'
        ACCEPTED = 'accepted', 'Acceptée'
        REJECTED = 'rejected', 'Refusée'
        WITHDRAWN = 'withdrawn', 'Retirée'

    job       = models.ForeignKey('jobs.Job', on_delete=models.CASCADE, related_name='applications')
    freelance = models.ForeignKey('users.User', on_delete=models.CASCADE,
                                   related_name='applications',
                                   limit_choices_to={'role': 'freelance'})

    # Détails de la candidature
    cover_letter = models.TextField(verbose_name='Lettre de motivation')
    proposed_rate = models.DecimalField(
        max_digits=10, decimal_places=2,
        validators=[MinValueValidator(0)],
        verbose_name='Tarif proposé (DT)'
    )
    estimated_days = models.PositiveIntegerField(verbose_name='Délai estimé (jours)')

    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PENDING)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name        = 'Candidature'
        verbose_name_plural = 'Candidatures'
        ordering            = ['-created_at']
        # Un freelance ne peut postuler qu'une fois par mission
        unique_together = ['job', 'freelance']

    def __str__(self):
        return f"{self.freelance.get_full_name()} → {self.job.title} [{self.status}]"

    def accept(self):
        """Accepter cette candidature et rejeter les autres"""
        self.status = self.Status.ACCEPTED
        self.save()

        # Affecter le freelance à la mission
        job = self.job
        job.assigned_freelance = self.freelance
        job.status = 'in_progress'
        job.save()

        # Rejeter les autres candidatures
        Application.objects.filter(job=job).exclude(pk=self.pk).update(
            status=self.Status.REJECTED
        )