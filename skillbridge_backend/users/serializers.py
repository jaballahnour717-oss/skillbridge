"""
users/serializers.py
"""

from rest_framework import serializers
from django.contrib.auth.password_validation import validate_password
from .models import User, FreelanceProfile, ClientProfile, Skill


class SkillSerializer(serializers.ModelSerializer):
    class Meta:
        model  = Skill
        fields = ['id', 'name', 'category', 'icon']


class RegisterSerializer(serializers.ModelSerializer):
    """Inscription d'un nouvel utilisateur"""
    password  = serializers.CharField(write_only=True, validators=[validate_password])
    password2 = serializers.CharField(write_only=True, label='Confirmer le mot de passe')

    class Meta:
        model  = User
        fields = ['email', 'first_name', 'last_name', 'role', 'password', 'password2']

    def validate(self, data):
        if data['password'] != data['password2']:
            raise serializers.ValidationError({'password': 'Les mots de passe ne correspondent pas.'})
        return data

    def create(self, validated_data):
        validated_data.pop('password2')
        user = User.objects.create_user(**validated_data)

        # Créer le profil selon le rôle
        if user.role == User.Role.FREELANCE:
            FreelanceProfile.objects.create(user=user)
        else:
            ClientProfile.objects.create(user=user)

        return user


class FreelanceProfileSerializer(serializers.ModelSerializer):
    skills     = SkillSerializer(many=True, read_only=True)
    skill_ids  = serializers.PrimaryKeyRelatedField(
        many=True, queryset=Skill.objects.all(),
        write_only=True, source='skills', required=False
    )
    full_name  = serializers.SerializerMethodField()
    email      = serializers.EmailField(source='user.email', read_only=True)

    class Meta:
        model  = FreelanceProfile
        fields = [
            'id', 'full_name', 'email', 'title', 'bio', 'avatar',
            'city', 'country', 'skills', 'skill_ids',
            'hourly_rate', 'availability',
            'total_jobs_done', 'average_rating',
            'portfolio_url', 'linkedin_url', 'github_url',
            'created_at',
        ]
        read_only_fields = ['total_jobs_done', 'average_rating', 'created_at']

    def get_full_name(self, obj):
        return obj.user.get_full_name()


class ClientProfileSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()
    email     = serializers.EmailField(source='user.email', read_only=True)

    class Meta:
        model  = ClientProfile
        fields = [
            'id', 'full_name', 'email', 'company', 'avatar',
            'description', 'website', 'city',
            'total_spent', 'total_jobs_posted', 'created_at',
        ]
        read_only_fields = ['total_spent', 'total_jobs_posted', 'created_at']

    def get_full_name(self, obj):
        return obj.user.get_full_name()

class UserSerializer(serializers.ModelSerializer):
    """Sérialiseur complet avec profil imbriqué"""
    freelance_profile = FreelanceProfileSerializer(read_only=True)
    client_profile    = ClientProfileSerializer(read_only=True)

    class Meta:
        model  = User
        fields = [
            'id', 'email', 'first_name', 'last_name', 'role',
            'is_verified', 'date_joined',
            'freelance_profile', 'client_profile',
        ]
        read_only_fields = ['is_verified', 'date_joined']

class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(required=True)
    new_password = serializers.CharField(required=True, validators=[validate_password])

    def validate_old_password(self, value):
        user = self.context['request'].user
        if not user.check_password(value):
            raise serializers.ValidationError("Ancien mot de passe incorrect.")
        return value