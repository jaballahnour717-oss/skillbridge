"""
tests/test_api.py — Tests automatisés de l'API SkillBridge
Lancer avec : pytest ou python manage.py test
"""

import pytest
from django.urls import reverse
from rest_framework.test import APIClient
from rest_framework import status

from users.models import User, FreelanceProfile, ClientProfile, Skill
from jobs.models import Job
from applications.models import Application


# ─── FIXTURES ──────────────────────────────────────────────────

@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def client_user(db):
    user = User.objects.create_user(
        email='client@test.com',
        password='TestPass123!',
        first_name='Ahmed',
        last_name='Ben Salah',
        role=User.Role.CLIENT
    )
    ClientProfile.objects.create(user=user)
    return user


@pytest.fixture
def freelance_user(db):
    user = User.objects.create_user(
        email='freelance@test.com',
        password='TestPass123!',
        first_name='Sami',
        last_name='Belhaj',
        role=User.Role.FREELANCE
    )
    FreelanceProfile.objects.create(user=user, hourly_rate=45, availability=True)
    return user


@pytest.fixture
def auth_client(api_client, client_user):
    api_client.force_authenticate(user=client_user)
    return api_client


@pytest.fixture
def auth_freelance(api_client, freelance_user):
    api_client.force_authenticate(user=freelance_user)
    return api_client


@pytest.fixture
def sample_job(db, client_user):
    return Job.objects.create(
        client=client_user,
        title='Développeur React',
        description='Besoin d un dev React pour un projet e-commerce.',
        category='dev',
        job_type=Job.Type.FIXED,
        budget_min=500,
        budget_max=1000,
        status=Job.Status.OPEN,
    )


# ─── TESTS INSCRIPTION ─────────────────────────────────────────

@pytest.mark.django_db
class TestRegister:
    def test_register_client_success(self, api_client):
        url  = reverse('register')
        data = {
            'email': 'nouveau@test.com',
            'first_name': 'Lina',
            'last_name': 'Gharbi',
            'role': 'client',
            'password': 'TestPass123!',
            'password2': 'TestPass123!',
        }
        response = api_client.post(url, data)
        assert response.status_code == status.HTTP_201_CREATED
        assert User.objects.filter(email='nouveau@test.com').exists()

    def test_register_passwords_mismatch(self, api_client):
        url  = reverse('register')
        data = {
            'email': 'test@test.com',
            'first_name': 'Test',
            'last_name': 'User',
            'role': 'freelance',
            'password': 'TestPass123!',
            'password2': 'AutrePass456!',
        }
        response = api_client.post(url, data)
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_register_duplicate_email(self, api_client, client_user):
        url  = reverse('register')
        data = {
            'email': 'client@test.com',   # déjà utilisé
            'first_name': 'Autre',
            'last_name': 'User',
            'role': 'client',
            'password': 'TestPass123!',
            'password2': 'TestPass123!',
        }
        response = api_client.post(url, data)
        assert response.status_code == status.HTTP_400_BAD_REQUEST


# ─── TESTS JWT ─────────────────────────────────────────────────

@pytest.mark.django_db
class TestAuthentication:
    def test_login_success(self, api_client, client_user):
        url      = reverse('token_obtain')
        response = api_client.post(url, {'email': 'client@test.com', 'password': 'TestPass123!'})
        assert response.status_code == status.HTTP_200_OK
        assert 'access' in response.data
        assert 'refresh' in response.data

    def test_login_wrong_password(self, api_client, client_user):
        url      = reverse('token_obtain')
        response = api_client.post(url, {'email': 'client@test.com', 'password': 'WrongPass!'})
        assert response.status_code == status.HTTP_401_UNAUTHORIZED

    def test_me_endpoint_authenticated(self, auth_client):
        url      = reverse('me')
        response = auth_client.get(url)
        assert response.status_code == status.HTTP_200_OK
        assert response.data['email'] == 'client@test.com'

    def test_me_endpoint_unauthenticated(self, api_client):
        url      = reverse('me')
        response = api_client.get(url)
        assert response.status_code == status.HTTP_401_UNAUTHORIZED


# ─── TESTS MISSIONS ────────────────────────────────────────────

@pytest.mark.django_db
class TestJobs:
    def test_list_jobs_public(self, api_client, sample_job):
        url      = reverse('job-list-create')
        response = api_client.get(url)
        assert response.status_code == status.HTTP_200_OK
        assert response.data['count'] >= 1

    def test_create_job_as_client(self, auth_client):
        url  = reverse('job-list-create')
        data = {
            'title': 'Designer UI/UX',
            'description': 'Besoin d un designer pour refaire notre site web.',
            'category': 'design',
            'job_type': 'fixed',
            'budget_min': 300,
            'budget_max': 600,
        }
        response = auth_client.post(url, data)
        assert response.status_code == status.HTTP_201_CREATED
        assert Job.objects.filter(title='Designer UI/UX').exists()

    def test_create_job_as_freelance_forbidden(self, auth_freelance):
        url  = reverse('job-list-create')
        data = {
            'title': 'Mission illégitime',
            'description': 'Un freelance ne peut pas créer de mission.',
            'category': 'dev',
            'job_type': 'fixed',
            'budget_min': 100,
        }
        response = auth_freelance.post(url, data)
        assert response.status_code == status.HTTP_403_FORBIDDEN

    def test_filter_jobs_by_category(self, api_client, sample_job):
        url      = reverse('job-list-create')
        response = api_client.get(url, {'category': 'dev'})
        assert response.status_code == status.HTTP_200_OK
        for job in response.data['results']:
            assert job['category'] == 'dev'


# ─── TESTS CANDIDATURES ────────────────────────────────────────

@pytest.mark.django_db
class TestApplications:
    def test_apply_as_freelance(self, auth_freelance, sample_job):
        url  = reverse('apply')
        data = {
            'job': sample_job.id,
            'cover_letter': 'Je suis le candidat parfait pour ce projet.',
            'proposed_rate': 800,
            'estimated_days': 14,
        }
        response = auth_freelance.post(url, data)
        assert response.status_code == status.HTTP_201_CREATED
        assert Application.objects.filter(job=sample_job).exists()

    def test_apply_twice_forbidden(self, auth_freelance, sample_job, freelance_user):
        Application.objects.create(
            job=sample_job, freelance=freelance_user,
            cover_letter='Première candidature.', proposed_rate=800, estimated_days=10
        )
        url  = reverse('apply')
        data = {
            'job': sample_job.id,
            'cover_letter': 'Deuxième tentative.',
            'proposed_rate': 750,
            'estimated_days': 12,
        }
        response = auth_freelance.post(url, data)
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_client_cannot_apply(self, auth_client, sample_job):
        url  = reverse('apply')
        data = {
            'job': sample_job.id,
            'cover_letter': 'Un client ne peut pas postuler.',
            'proposed_rate': 500,
            'estimated_days': 7,
        }
        response = auth_client.post(url, data)
        assert response.status_code == status.HTTP_403_FORBIDDEN