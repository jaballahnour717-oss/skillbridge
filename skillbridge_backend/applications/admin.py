from django.contrib import admin
from .models import Application

@admin.register(Application)
class ApplicationAdmin(admin.ModelAdmin):
    list_display    = ['freelance', 'job', 'proposed_rate', 'estimated_days', 'status', 'created_at']
    list_filter     = ['status']
    search_fields   = ['freelance__email', 'job__title']
    readonly_fields = ['created_at', 'updated_at']