"""
payments/urls.py
"""

from django.urls import path
from . import views

urlpatterns = [
    path('',                    views.PaymentCreateView.as_view(), name='payment-create'),
    path('mine/',               views.MyPaymentsView.as_view(),    name='my-payments'),
    path('<int:pk>/release/',   views.release_payment,             name='release-payment'),
]