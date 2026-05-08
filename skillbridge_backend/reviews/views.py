from rest_framework import generics, permissions
from .models import Review
from .serializers import ReviewSerializer
from users.permissions import IsClient


class ReviewCreateView(generics.CreateAPIView):
    serializer_class   = ReviewSerializer
    permission_classes = [permissions.IsAuthenticated, IsClient]


class FreelanceReviewsView(generics.ListAPIView):
    serializer_class   = ReviewSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        return Review.objects.filter(
            freelance_id=self.kwargs['freelance_id']
        ).select_related('client', 'job')