"""
applications/urls.py
"""

from django.urls import path
from . import views

urlpatterns = [
    path('',                          views.ApplicationCreateView.as_view(),  name='apply'),
    path('mine/',                     views.MyApplicationsView.as_view(),     name='my-applications'),
    path('job/<int:job_id>/',         views.JobApplicationsView.as_view(),    name='job-applications'),
    path('<int:pk>/accept/',          views.accept_application,               name='accept-application'),
    path('<int:pk>/withdraw/',        views.withdraw_application,             name='withdraw-application'),
]