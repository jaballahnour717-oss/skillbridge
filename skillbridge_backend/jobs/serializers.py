"""
jobs/serializers.py
"""

from rest_framework import serializers
from .models import Job
from users.serializers import SkillSerializer, ClientProfileSerializer


class JobListSerializer(serializers.ModelSerializer):
    """Sérialiseur léger pour la liste des missions"""
    skills_required   = SkillSerializer(many=True, read_only=True)
    skill_ids         = serializers.PrimaryKeyRelatedField(
        many=True, write_only=True, source='skills_required',
        queryset=__import__('users.models', fromlist=['Skill']).Skill.objects.all(),
        required=False
    )
    client_name       = serializers.SerializerMethodField()
    application_count = serializers.ReadOnlyField()
    budget_display    = serializers.ReadOnlyField()

    class Meta:
        model  = Job
        fields = [
            'id', 'title', 'category', 'job_type', 'level',
            'budget_min', 'budget_max', 'budget_display',
            'skills_required', 'skill_ids',
            'status', 'is_urgent', 'deadline', 'duration_days',
            'client_name', 'application_count',
            'created_at',
        ]
        read_only_fields = ['created_at']

    def get_client_name(self, obj):
        return obj.client.get_full_name()


class JobDetailSerializer(JobListSerializer):
    """Sérialiseur complet avec description"""
    class Meta(JobListSerializer.Meta):
        fields = JobListSerializer.Meta.fields + ['description', 'updated_at']


class JobCreateSerializer(serializers.ModelSerializer):
    """Sérialiseur pour la création d'une mission"""
    skill_ids = serializers.PrimaryKeyRelatedField(
        many=True, write_only=True, source='skills_required',
        queryset=__import__('users.models', fromlist=['Skill']).Skill.objects.all(),
        required=False
    )

    class Meta:
        model  = Job
        fields = [
            'title', 'description', 'category', 'job_type', 'level',
            'budget_min', 'budget_max', 'deadline', 'duration_days',
            'is_urgent', 'skill_ids',
        ]

    def validate(self, data):
        if data.get('budget_max') and data['budget_max'] < data['budget_min']:
            raise serializers.ValidationError(
                {'budget_max': 'Le budget maximum doit être supérieur au minimum.'}
            )
        return data

    def create(self, validated_data):
        skills = validated_data.pop('skills_required', [])
        job = Job.objects.create(**validated_data)
        job.skills_required.set(skills)
        return job