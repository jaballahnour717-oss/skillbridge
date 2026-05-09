"""
jobs/models.py — Missions / Offres de projet
"""

from django.db import models
from django.core.validators import MinValueValidator


class Job(models.Model):
    """
    Mission publiée par un client
    """
    class Status(models.TextChoices):
        DRAFT     = 'draft',     'Brouillon'
        OPEN      = 'open',      'Ouverte'
        IN_PROGRESS = 'in_progress', 'En cours'
        COMPLETED = 'completed', 'Terminée'
        CANCELLED = 'cancelled', 'Annulée'

    class Type(models.TextChoices):
        FIXED    = 'fixed',    'Prix fixe'
        HOURLY   = 'hourly',   'Tarif horaire'
        MONTHLY  = 'monthly',  'Mensuel'

    class Level(models.TextChoices):
        BEGINNER     = 'beginner',     'Débutant'
        INTERMEDIATE = 'intermediate', 'Intermédiaire'
        EXPERT       = 'expert',       'Expert'

    # Relations
    client = models.ForeignKey(
        'users.User', on_delete=models.CASCADE,
        related_name='jobs', limit_choices_to={'role': 'client'}
    )
    assigned_freelance = models.ForeignKey(
        'users.User', on_delete=models.SET_NULL,
        null=True, blank=True, related_name='assigned_jobs',
        limit_choices_to={'role': 'freelance'}
    )
    skills_required = models.ManyToManyField(
        'users.Skill', blank=True, related_name='jobs'
    )

    # Informations principales
    title       = models.CharField(max_length=150, verbose_name='Titre de la mission')
    description = models.TextField(verbose_name='Description détaillée')
    category    = models.CharField(max_length=20, choices=[
        ('dev', 'Développement'),
        ('design', 'Design'),
        ('mobile', 'Mobile'),
        ('data', 'Data & IA'),
        ('marketing', 'Marketing'),
        ('redaction', 'Rédaction'),
        ('autre', 'Autre'),
    ])

    # Budget
    job_type   = models.CharField(max_length=10, choices=Type.choices, default=Type.FIXED)
    budget_min = models.DecimalField(max_digits=10, decimal_places=2,
                                      validators=[MinValueValidator(0)],
                                      verbose_name='Budget minimum (DT)')
    budget_max = models.DecimalField(max_digits=10, decimal_places=2,
                                      null=True, blank=True,
                                      verbose_name='Budget maximum (DT)')

    # Détails
    level         = models.CharField(max_length=15, choices=Level.choices, default=Level.INTERMEDIATE)
    deadline      = models.DateField(null=True, blank=True, verbose_name='Date limite')
    duration_days = models.PositiveIntegerField(null=True, blank=True, verbose_name='Durée estimée (jours)')
    is_urgent     = models.BooleanField(default=False, verbose_name='Mission urgente')

    # Statut
    status = models.CharField(max_length=15, choices=Status.choices, default=Status.OPEN)

    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name        = 'Mission'
        verbose_name_plural = 'Missions'
        ordering            = ['-created_at']
        indexes = [
            models.Index(fields=['status', 'category']),
            models.Index(fields=['created_at']),
        ]

    def __str__(self):
        return f"[{self.status}] {self.title}"

    @property
    def budget_display(self):
        if self.budget_max:
            return f"{self.budget_min} – {self.budget_max} DT"
        return f"{self.budget_min} DT"

    @property
    def application_count(self):
        return self.applications.count()

    def save(self, *args, **kwargs):
        is_new = self.pk is None
        super().save(*args, **kwargs)
        # Incrémenter le compteur du client lors de la création
        if is_new and self.client.role == 'client':
            profile = self.client.client_profile
            profile.total_jobs_posted += 1
            profile.save(update_fields=['total_jobs_posted'])