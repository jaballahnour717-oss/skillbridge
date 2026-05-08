"""
reviews/models.py — Système d'évaluation
"""

from django.db import models
from django.core.validators import MinValueValidator, MaxValueValidator


class Review(models.Model):
    """
    Avis laissé par un client sur un freelance après la fin d'une mission
    """
    job       = models.OneToOneField('jobs.Job', on_delete=models.CASCADE, related_name='review')
    client    = models.ForeignKey('users.User', on_delete=models.CASCADE, related_name='reviews_given')
    freelance = models.ForeignKey('users.User', on_delete=models.CASCADE, related_name='reviews_received')

    rating    = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)],
        verbose_name='Note (1-5)'
    )
    comment   = models.TextField(verbose_name='Commentaire')

    # Critères détaillés
    rating_quality      = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)], default=5)
    rating_communication = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)], default=5)
    rating_deadlines    = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)], default=5)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name        = 'Avis'
        verbose_name_plural = 'Avis'
        ordering            = ['-created_at']

    def __str__(self):
        return f"Avis de {self.client.get_full_name()} → {self.freelance.get_full_name()} ({self.rating}/5)"

    def save(self, *args, **kwargs):
        # Note globale = moyenne des 3 critères
        self.rating = round((self.rating_quality + self.rating_communication + self.rating_deadlines) / 3)
        super().save(*args, **kwargs)
        # Mettre à jour la note moyenne du freelance
        self.freelance.freelance_profile.update_rating()