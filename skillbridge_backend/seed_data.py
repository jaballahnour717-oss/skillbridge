# skillbridge_backend/seed_data.py
# Lancer avec : python seed_data.py  OU  python manage.py shell < seed_data.py

import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'skillbridge.settings')
django.setup()

from users.models import User, FreelanceProfile, ClientProfile, Skill
from jobs.models import Job

print("🌱 Création des données de test...")

# ─── COMPÉTENCES ───────────────────────────────────────────────
skills_data = [
    ('Django',        'dev'),
    ('React',         'dev'),
    ('Python',        'dev'),
    ('PostgreSQL',    'dev'),
    ('FastAPI',       'dev'),
    ('Next.js',       'dev'),
    ('Flutter',       'mobile'),
    ('React Native',  'mobile'),
    ('Figma',         'design'),
    ('UI/UX',         'design'),
    ('Branding',      'design'),
    ('TensorFlow',    'data'),
    ('Machine Learning', 'data'),
    ('SEO',           'redaction'),
    ('Copywriting',   'redaction'),
    ('Marketing Digital', 'marketing'),
]

skills = {}
for name, cat in skills_data:
    s, _ = Skill.objects.get_or_create(name=name, defaults={'category': cat})
    skills[name] = s
print(f"  ✅ {len(skills)} compétences créées")

# ─── CLIENTS ───────────────────────────────────────────────────
client1, _ = User.objects.get_or_create(
    email='ahmed@startup.tn',
    defaults={
        'first_name': 'Ahmed', 'last_name': 'Ben Salah',
        'role': 'client', 'is_verified': True,
    }
)
client1.set_password('Test1234!')
client1.save()
ClientProfile.objects.get_or_create(user=client1, defaults={'company': 'StartupTN', 'city': 'Tunis'})

client2, _ = User.objects.get_or_create(
    email='lina@agency.tn',
    defaults={
        'first_name': 'Lina', 'last_name': 'Gharbi',
        'role': 'client', 'is_verified': True,
    }
)
client2.set_password('Test1234!')
client2.save()
ClientProfile.objects.get_or_create(user=client2, defaults={'company': 'AgencyPro', 'city': 'Sfax'})
print("  ✅ 2 clients créés")

# ─── FREELANCES ────────────────────────────────────────────────
freelances_data = [
    {
        'email': 'sami@dev.tn', 'first_name': 'Sami', 'last_name': 'Belhaj',
        'profile': {'title': 'Développeur Full Stack', 'city': 'Tunis', 'hourly_rate': 45, 'availability': True,
                    'bio': 'Développeur passionné avec 5 ans d\'expérience en Django et React.'},
        'skills': ['Django', 'React', 'PostgreSQL', 'Python'],
    },
    {
        'email': 'yasmine@data.tn', 'first_name': 'Yasmine', 'last_name': 'Trabelsi',
        'profile': {'title': 'Data Scientist', 'city': 'Tunis', 'hourly_rate': 55, 'availability': True,
                    'bio': 'Spécialiste ML et IA avec expertise en TensorFlow et Python.'},
        'skills': ['Python', 'TensorFlow', 'Machine Learning'],
    },
    {
        'email': 'mehdi@mobile.tn', 'first_name': 'Mehdi', 'last_name': 'Karoui',
        'profile': {'title': 'Développeur Mobile', 'city': 'Sousse', 'hourly_rate': 40, 'availability': False,
                    'bio': 'Expert Flutter et React Native pour apps iOS et Android.'},
        'skills': ['Flutter', 'React Native'],
    },
    {
        'email': 'nour@design.tn', 'first_name': 'Nour', 'last_name': 'Ben Ali',
        'profile': {'title': 'Designer UI/UX', 'city': 'Tunis', 'hourly_rate': 38, 'availability': True,
                    'bio': 'Designer créative spécialisée en Figma et identité visuelle.'},
        'skills': ['Figma', 'UI/UX', 'Branding'],
    },
]

for fd in freelances_data:
    user, _ = User.objects.get_or_create(
        email=fd['email'],
        defaults={'first_name': fd['first_name'], 'last_name': fd['last_name'],
                  'role': 'freelance', 'is_verified': True}
    )
    user.set_password('Test1234!')
    user.save()
    profile, _ = FreelanceProfile.objects.get_or_create(user=user, defaults=fd['profile'])
    profile.skills.set([skills[s] for s in fd['skills'] if s in skills])
print("  ✅ 4 freelances créés")

# ─── MISSIONS ──────────────────────────────────────────────────
jobs_data = [
    {
        'client': client1, 'title': 'Développement app e-commerce Next.js + Django',
        'description': 'Besoin d\'un développeur full stack pour créer une boutique en ligne complète avec paiement Flouci intégré. Le projet inclut un back-office admin et une API REST.',
        'category': 'dev', 'job_type': 'fixed', 'budget_min': 800, 'budget_max': 1200,
        'is_urgent': False, 'level': 'intermediate', 'duration_days': 30,
        'skills': ['Django', 'React', 'PostgreSQL'],
    },
    {
        'client': client1, 'title': 'Création logo et charte graphique startup fintech',
        'description': 'Startup fintech tunisienne cherche un designer expérimenté pour créer son identité visuelle complète : logo, couleurs, typographies et guide de marque.',
        'category': 'design', 'job_type': 'fixed', 'budget_min': 300, 'budget_max': 500,
        'is_urgent': False, 'level': 'expert', 'duration_days': 14,
        'skills': ['Figma', 'Branding'],
    },
    {
        'client': client2, 'title': 'Intégration API paiement Flouci dans Django',
        'description': 'Besoin d\'intégrer rapidement l\'API Flouci dans une application Django existante. Mission courte estimée à 2-3 jours de travail.',
        'category': 'dev', 'job_type': 'fixed', 'budget_min': 150, 'budget_max': 250,
        'is_urgent': True, 'level': 'intermediate', 'duration_days': 3,
        'skills': ['Django', 'Python'],
    },
    {
        'client': client2, 'title': 'Dashboard Data Analytics Power BI',
        'description': 'Nous cherchons un data analyst pour analyser nos données de ventes et créer un tableau de bord interactif. Export Excel inclus.',
        'category': 'data', 'job_type': 'hourly', 'budget_min': 40, 'budget_max': 60,
        'is_urgent': False, 'level': 'expert', 'duration_days': 20,
        'skills': ['Python', 'Machine Learning'],
    },
    {
        'client': client1, 'title': 'Application mobile Flutter — livraison',
        'description': 'Développement d\'une application mobile de livraison pour iOS et Android avec Flutter. Géolocalisation, notifications push et paiement intégrés.',
        'category': 'mobile', 'job_type': 'fixed', 'budget_min': 1500, 'budget_max': 2500,
        'is_urgent': False, 'level': 'expert', 'duration_days': 60,
        'skills': ['Flutter'],
    },
]

for jd in jobs_data:
    job_skills = jd.pop('skills')
    job, created = Job.objects.get_or_create(
        title=jd['title'],
        defaults={**jd, 'status': 'open'}
    )
    job.skills_required.set([skills[s] for s in job_skills if s in skills])

print(f"  ✅ {Job.objects.count()} missions créées")

print()
print("=" * 50)
print("🎉 Base de données peuplée avec succès !")
print()
print("  Comptes de test :")
print("  👤 Client   : ahmed@startup.tn  / Test1234!")
print("  👤 Client   : lina@agency.tn    / Test1234!")
print("  👤 Freelance: sami@dev.tn       / Test1234!")
print("  👤 Freelance: yasmine@data.tn   / Test1234!")
print("  👤 Freelance: mehdi@mobile.tn   / Test1234!")
print("  👤 Freelance: nour@design.tn    / Test1234!")
print()
print("  URLs à tester :")
print("  http://127.0.0.1:8000/api/jobs/")
print("  http://127.0.0.1:8000/api/users/freelances/")
print("  http://127.0.0.1:8000/api/users/stats/")
print("  http://127.0.0.1:8000/admin/")