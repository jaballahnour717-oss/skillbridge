"""
payments/serializers.py
"""

from rest_framework import serializers
from .models import Payment


class PaymentSerializer(serializers.ModelSerializer):
    client_name   = serializers.SerializerMethodField()
    freelance_name = serializers.SerializerMethodField()
    job_title     = serializers.CharField(source='job.title', read_only=True)

    class Meta:
        model  = Payment
        fields = [
            'id', 'reference', 'job', 'job_title',
            'client', 'client_name',
            'freelance', 'freelance_name',
            'amount', 'platform_fee', 'freelance_amount',
            'method', 'status',
            'paid_at', 'released_at', 'created_at',
            'external_ref',
        ]
        read_only_fields = [
            'reference', 'platform_fee', 'freelance_amount',
            'status', 'paid_at', 'released_at', 'created_at',
        ]

    def get_client_name(self, obj):
        return obj.client.get_full_name()

    def get_freelance_name(self, obj):
        return obj.freelance.get_full_name()