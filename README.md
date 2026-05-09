# SkillBridge — Backend Django

> Plateforme de mise en relation freelances/clients tunisienne  
> **Stack** : Django 4.2 · DRF · PostgreSQL · JWT · Docker

---

## 📁 Structure du projet

```
skillbridge_backend/
│
├── skillbridge/              ← Configuration Django principale
│   ├── settings.py           ← Paramètres (DB, JWT, CORS, email…)
│   ├── urls.py               ← URLs racine
│   └── wsgi.py
│
├── users/                    ← App : Utilisateurs & profils
│   ├── models.py             ← User, FreelanceProfile, ClientProfile, Skill
│   ├── serializers.py
│   ├── views.py
│   ├── urls.py
│   ├── permissions.py        ← IsFreelance, IsClient, IsOwnerOrReadOnly
│   └── admin.py
│
├── jobs/                     ← App : Missions
│   ├── models.py             ← Job (status, budget, type, level…)
│   ├── serializers.py
│   ├── views.py
│   └── urls.py
│
├── applications/             ← App : Candidatures
│   ├── models.py             ← Application (accept → démarre mission)
│   ├── serializers.py
│   ├── views.py
│   └── urls.py
│
├── reviews/                  ← App : Avis & notations
│   ├── models.py             ← Review (3 critères, moyenne auto)
│   ├── serializers.py
│   ├── views.py
│   └── urls.py
│
├── payments/                 ← App : Paiements sécurisés (Escrow)
│   ├── models.py             ← Payment (held → released, commission 8%)
│   ├── serializers.py
│   ├── views.py
│   └── urls.py
│
├── microservices/            ← Microservices indépendants (FastAPI)
│   ├── api_gateway/          ← Point d'entrée unique (port 80)
│   ├── notification_service/ ← Emails automatiques (port 8001)
│   ├── search_service/       ← Recherche Elasticsearch (port 8002)
│   └── chat_service/         ← Chat temps réel WebSocket (port 8003)
│
├── tests/
│   └── test_api.py           ← Tests automatisés (pytest)
│
├── requirements.txt
├── .env.example
├── Dockerfile
├── docker-compose.yml                    ← Mode simple (Django seul)
└── docker-compose.microservices.yml      ← Mode complet (tous les services)
```

---

## 🚀 Installation rapide

### 1. Cloner et configurer

```bash
git clone https://github.com/votre-groupe/skillbridge-backend.git
cd skillbridge_backend

cp .env.example .env
# Éditez .env avec vos valeurs
```

### 2. Créer l'environnement virtuel

```bash
python -m venv venv
source venv/bin/activate        # Linux/Mac
# ou
venv\Scripts\activate           # Windows

pip install -r requirements.txt
```

### 3. Configurer la base de données

```bash
# Créer la base PostgreSQL
createdb skillbridge_db

# Appliquer les migrations
python manage.py makemigrations
python manage.py migrate

# Créer un superutilisateur admin
python manage.py createsuperuser
```

### 4. Lancer le serveur

```bash
python manage.py runserver
# API disponible sur : http://localhost:8000
# Admin Django      : http://localhost:8000/admin
```

---

## 🐳 Lancement avec Docker

### Mode simple (Django + PostgreSQL)
```bash
docker-compose up --build
```

### Mode microservices complet
```bash
docker-compose -f docker-compose.microservices.yml up --build
```

---

## 🔌 Endpoints de l'API

### Auth JWT
| Méthode | URL | Description |
|---------|-----|-------------|
| POST | `/api/auth/login/` | Connexion → access + refresh tokens |
| POST | `/api/auth/refresh/` | Renouveler le token |
| POST | `/api/auth/logout/` | Déconnexion (blacklist) |

### Utilisateurs
| Méthode | URL | Description |
|---------|-----|-------------|
| POST | `/api/users/register/` | Inscription |
| GET/PUT | `/api/users/me/` | Profil connecté |
| POST | `/api/users/change-password/` | Changer mot de passe |
| GET | `/api/users/freelances/` | Liste freelances (avec filtres) |
| GET/PUT | `/api/users/freelances/<id>/` | Profil freelance |
| GET | `/api/users/skills/` | Liste compétences |
| GET | `/api/users/stats/` | Statistiques plateforme |

### Missions
| Méthode | URL | Description |
|---------|-----|-------------|
| GET | `/api/jobs/` | Liste missions ouvertes |
| POST | `/api/jobs/` | Créer une mission (client) |
| GET/PUT/DELETE | `/api/jobs/<id>/` | Détail mission |
| GET | `/api/jobs/my-jobs/` | Mes missions |
| POST | `/api/jobs/<id>/close/` | Clôturer une mission |

### Candidatures
| Méthode | URL | Description |
|---------|-----|-------------|
| POST | `/api/applications/` | Postuler (freelance) |
| GET | `/api/applications/mine/` | Mes candidatures |
| GET | `/api/applications/job/<job_id>/` | Candidatures d'une mission |
| POST | `/api/applications/<id>/accept/` | Accepter (client) |
| POST | `/api/applications/<id>/withdraw/` | Retirer (freelance) |

### Avis
| Méthode | URL | Description |
|---------|-----|-------------|
| POST | `/api/reviews/` | Laisser un avis (client) |
| GET | `/api/reviews/freelance/<id>/` | Avis d'un freelance |

### Paiements
| Méthode | URL | Description |
|---------|-----|-------------|
| POST | `/api/payments/` | Initier un paiement |
| GET | `/api/payments/mine/` | Mon historique |
| POST | `/api/payments/<id>/release/` | Libérer le paiement |

---

## 🧩 Architecture Microservices

```
                        ┌─────────────────┐
   Next.js / Angular    │   API GATEWAY   │  :80
   ──────────────────▶  │   (FastAPI)     │
                        └────────┬────────┘
                                 │ route selon le préfixe
              ┌──────────────────┼──────────────────┐
              ▼                  ▼                   ▼                   ▼
    ┌─────────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
    │ Django Backend  │  │ Notification │  │    Search    │  │    Chat      │
    │  (DRF + JWT)    │  │   Service    │  │   Service    │  │   Service    │
    │    :8000        │  │  (FastAPI)   │  │  (FastAPI +  │  │ (FastAPI +   │
    │                 │  │    :8001     │  │  Elastic)    │  │  WebSocket)  │
    └────────┬────────┘  └──────┬───────┘  │    :8002     │  │    :8003     │
             │                  │          └──────────────┘  └──────┬───────┘
             ▼                  │                                    │
    ┌─────────────────┐         │          ┌──────────────┐         │
    │   PostgreSQL    │         │          │Elasticsearch │         │
    │   (données)     │         │          │  (recherche) │         │
    └─────────────────┘         │          └──────────────┘         │
                                │          ┌──────────────┐         │
                                └─────────▶│    Redis     │◀────────┘
                                           │ (cache/pub-  │
                                           │  sub/sessions│
                                           └──────────────┘
```

### Rôle de chaque microservice

| Service | Port | Tech | Rôle |
|---------|------|------|------|
| **API Gateway** | 80 | FastAPI | Routage, rate limiting, logging |
| **Backend** | 8000 | Django + DRF | CRUD principal, authentification, logique métier |
| **Notification** | 8001 | FastAPI | Emails automatiques (inscription, candidature, paiement…) |
| **Search** | 8002 | FastAPI + Elasticsearch | Recherche full-text, filtres avancés, autocomplétion |
| **Chat** | 8003 | FastAPI + WebSocket | Messagerie temps réel entre clients et freelances |

---

## 🧪 Tests

```bash
# Lancer tous les tests
pytest

# Avec rapport de couverture
pytest --cov=. --cov-report=html

# Tests d'une app spécifique
pytest tests/test_api.py::TestJobs -v
```

---

## 🔄 Workflow Git (collaboration en binôme)

```bash
# Cloner le repo
git clone https://github.com/votre-groupe/skillbridge-backend.git

# Créer une branche feature
git checkout -b feature/auth-system

# Travailler, commiter
git add .
git commit -m "feat(users): add JWT authentication"

# Pousser et créer une Pull Request
git push origin feature/auth-system
```

### Branches recommandées
```
main              ← Production stable
develop           ← Intégration continue
feature/auth      ← Authentification & profils
feature/jobs      ← Gestion des missions
feature/search    ← Microservice recherche
feature/chat      ← Microservice messagerie
```

---

## 👥 Équipe

| Membre | Responsabilité |
|--------|---------------|
| Étudiant 1 | Backend Django (models, API, auth, tests) |
| Étudiant 2 | Frontend Next.js + Microservices (search, chat) |