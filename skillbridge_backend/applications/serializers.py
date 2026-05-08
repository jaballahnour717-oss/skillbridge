"""
applications/serializers.py
"""

from rest_framework import serializers
from .models import Application


class ApplicationSerializer(serializers.ModelSerializer):
    freelance_name   = serializers.SerializerMethodField()
    freelance_rating = serializers.SerializerMethodField()
    job_title        = serializers.CharField(source='job.title', read_only=True)

    class Meta:
        model  = Application
        fields = [
            'id', 'job', 'job_title',
            'freelance', 'freelance_name', 'freelance_rating',
            'cover_letter', 'proposed_rate', 'estimated_days',
            'status', 'created_at',
        ]
        read_only_fields = ['freelance', 'status', 'created_at']

    def get_freelance_name(self, obj):
        return obj.freelance.get_full_name()

    def get_freelance_rating(self, obj):
        try:
            return str(obj.freelance.freelance_profile.average_rating)
        except Exception:
            return '0.00'

    def validate_job(self, job):
        if job.status != 'open':
            raise serializers.ValidationError("Cette mission n'accepte plus de candidatures.")
        return job

    def validate(self, data):
        request = self.context['request']
        # Vérifier que le freelance n'a pas déjà postulé
        if Application.objects.filter(job=data['job'], freelance=request.user).exists():
            raise serializers.ValidationError("Vous avez déjà postulé à cette mission.")
        return data

    def create(self, validated_data):
        validated_data['freelance'] = self.context['request'].user
        return super().create(validated_data)