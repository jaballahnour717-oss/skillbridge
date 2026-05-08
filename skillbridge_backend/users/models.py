"""
users/models.py — Modèle utilisateur personnalisé
"""

from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models
from django.utils import timezone


class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError("L'email est obligatoire")
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        return self.create_user(email, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    """
    Utilisateur principal — peut être CLIENT ou FREELANCE
    """
    class Role(models.TextChoices):
        CLIENT    = 'client',    'Client'
        FREELANCE = 'freelance', 'Freelance'

    email      = models.EmailField(unique=True, verbose_name='Adresse email')
    first_name = models.CharField(max_length=50, verbose_name='Prénom')
    last_name  = models.CharField(max_length=50, verbose_name='Nom')
    role       = models.CharField(max_length=10, choices=Role.choices, default=Role.CLIENT)

    is_active  = models.BooleanField(default=True)
    is_staff   = models.BooleanField(default=False)
    is_verified = models.BooleanField(default=False, verbose_name='Email vérifié')

    date_joined = models.DateTimeField(default=timezone.now)
    last_login  = models.DateTimeField(null=True, blank=True)

    USERNAME_FIELD  = 'email'
    REQUIRED_FIELDS = ['first_name', 'last_name', 'role']

    objects = UserManager()

    class Meta:
        verbose_name = 'Utilisateur'
        verbose_name_plural = 'Utilisateurs'
        ordering = ['-date_joined']

    def __str__(self):
        return f"{self.get_full_name()} ({self.role})"

    def get_full_name(self):
        return f"{self.first_name} {self.last_name}".strip()

    @property
    def is_freelance(self):
        return self.role == self.Role.FREELANCE

    @property
    def is_client(self):
        return self.role == self.Role.CLIENT


class FreelanceProfile(models.Model):
    """
    Profil détaillé pour les freelances
    """
    user = models.OneToOneField(
        User, on_delete=models.CASCADE,
        related_name='freelance_profile'
    )

    # Bio & présentation
    bio        = models.TextField(blank=True, verbose_name='Biographie')
    title      = models.CharField(max_length=100, blank=True, verbose_name='Titre professionnel')
    avatar     = models.ImageField(upload_to='avatars/', null=True, blank=True)

    # Localisation
    city    = models.CharField(max_length=50, blank=True)
    country = models.CharField(max_length=50, default='Tunisie')

    # Compétences & tarif
    skills       = models.ManyToManyField('Skill', blank=True, related_name='freelancers')
    hourly_rate  = models.DecimalField(max_digits=8, decimal_places=2, null=True, blank=True,
                                        verbose_name='Tarif horaire (DT)')
    availability = models.BooleanField(default=True, verbose_name='Disponible')

    # Stats calculées
    total_jobs_done  = models.PositiveIntegerField(default=0)
    average_rating   = models.DecimalField(max_digits=3, decimal_places=2, default=0.00)

    # Liens
    portfolio_url = models.URLField(blank=True)
    linkedin_url  = models.URLField(blank=True)
    github_url    = models.URLField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Profil Freelance'

    def __str__(self):
        return f"Profil de {self.user.get_full_name()}"

    def update_rating(self):
        """Recalcule la note moyenne depuis les avis"""
        from reviews.models import Review
        reviews = Review.objects.filter(freelance=self.user)
        if reviews.exists():
            total = sum(r.rating for r in reviews)
            self.average_rating = round(total / reviews.count(), 2)
            self.save(update_fields=['average_rating'])


class ClientProfile(models.Model):
    """
    Profil pour les clients (entreprises ou particuliers)
    """
    user        = models.OneToOneField(User, on_delete=models.CASCADE, related_name='client_profile')
    company     = models.CharField(max_length=100, blank=True, verbose_name='Entreprise')
    avatar      = models.ImageField(upload_to='avatars/', null=True, blank=True)
    description = models.TextField(blank=True)
    website     = models.URLField(blank=True)
    city        = models.CharField(max_length=50, blank=True)

    total_spent       = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total_jobs_posted = models.PositiveIntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Profil Client'

    def __str__(self):
        return f"Profil de {self.user.get_full_name()}"


class Skill(models.Model):
    """
    Compétence / technologie
    """
    class Category(models.TextChoices):
        DEV       = 'dev',       'Développement'
        DESIGN    = 'design',    'Design'
        MOBILE    = 'mobile',    'Mobile'
        DATA      = 'data',      'Data & IA'
        MARKETING = 'marketing', 'Marketing'
        REDACTION = 'redaction', 'Rédaction'
        AUTRE     = 'autre',     'Autre'

    name     = models.CharField(max_length=50, unique=True)
    category = models.CharField(max_length=20, choices=Category.choices, default=Category.AUTRE)
    icon     = models.CharField(max_length=10, blank=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return self.name