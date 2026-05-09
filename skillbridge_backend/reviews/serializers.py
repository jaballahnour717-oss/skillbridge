from rest_framework import serializers
from .models import Review
from jobs.models import Job


class ReviewSerializer(serializers.ModelSerializer):
    client_name = serializers.SerializerMethodField()
    job_title   = serializers.CharField(source='job.title', read_only=True)

    class Meta:
        model  = Review
        fields = [
            'id', 'job', 'job_title',
            'client', 'client_name',
            'freelance',
            'rating', 'comment',
            'rating_quality', 'rating_communication', 'rating_deadlines',
            'created_at',
        ]
        read_only_fields = ['client', 'freelance', 'rating', 'created_at']

    def get_client_name(self, obj):
        return obj.client.get_full_name()

    def validate_job(self, job):
        request = self.context['request']
        if job.status != Job.Status.COMPLETED:
            raise serializers.ValidationError("Vous ne pouvez noter que les missions terminées.")
        if job.client != request.user:
            raise serializers.ValidationError("Vous n'êtes pas le client de cette mission.")
        if hasattr(job, 'review'):
            raise serializers.ValidationError("Un avis a déjà été soumis pour cette mission.")
        return job

    def create(self, validated_data):
        job = validated_data['job']
        validated_data['client']    = self.context['request'].user
        validated_data['freelance'] = job.assigned_freelance
        return super().create(validated_data)