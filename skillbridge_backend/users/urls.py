"""
users/urls.py
"""

from django.urls import path
from . import views

urlpatterns = [
    # Auth & compte
    path('register/',         views.RegisterView.as_view(),      name='register'),
    path('me/',               views.MeView.as_view(),            name='me'),
    path('change-password/',  views.ChangePasswordView.as_view(), name='change-password'),

    # Freelances
    path('freelances/',       views.FreelanceListView.as_view(),   name='freelance-list'),
    path('freelances/<int:pk>/', views.FreelanceDetailView.as_view(), name='freelance-detail'),

    # Clients
    path('clients/<int:pk>/', views.ClientDetailView.as_view(),   name='client-detail'),

    # Compétences
    path('skills/',           views.SkillListView.as_view(),      name='skill-list'),

    # Stats
    path('stats/',            views.platform_stats,               name='platform-stats'),
]