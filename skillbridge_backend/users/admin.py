"""
users/admin.py
"""
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import User, FreelanceProfile, ClientProfile, Skill


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display  = ['email', 'get_full_name', 'role', 'is_verified', 'is_active', 'date_joined']
    list_filter   = ['role', 'is_verified', 'is_active']
    search_fields = ['email', 'first_name', 'last_name']
    ordering      = ['-date_joined']
    fieldsets = (
        (None, {'fields': ('email', 'password')}),
        ('Informations personnelles', {'fields': ('first_name', 'last_name', 'role')}),
        ('Permissions', {'fields': ('is_active', 'is_staff', 'is_superuser', 'is_verified')}),
        ('Dates', {'fields': ('date_joined', 'last_login')}),
    )
    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('email', 'first_name', 'last_name', 'role', 'password1', 'password2'),
        }),
    )
    readonly_fields = ['date_joined', 'last_login']


@admin.register(FreelanceProfile)
class FreelanceProfileAdmin(admin.ModelAdmin):
    list_display  = ['user', 'title', 'city', 'hourly_rate', 'availability', 'average_rating', 'total_jobs_done']
    list_filter   = ['availability', 'city']
    search_fields = ['user__email', 'user__first_name', 'title']
    filter_horizontal = ['skills']


@admin.register(ClientProfile)
class ClientProfileAdmin(admin.ModelAdmin):
    list_display  = ['user', 'company', 'city', 'total_jobs_posted', 'total_spent']
    search_fields = ['user__email', 'company']


@admin.register(Skill)
class SkillAdmin(admin.ModelAdmin):
    list_display  = ['name', 'category', 'icon']
    list_filter   = ['category']
    search_fields = ['name']