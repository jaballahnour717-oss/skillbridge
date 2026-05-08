from django.urls import path
from . import views

urlpatterns = [
    path('',                              views.ReviewCreateView.as_view(),     name='review-create'),
    path('freelance/<int:freelance_id>/', views.FreelanceReviewsView.as_view(), name='freelance-reviews'),
]