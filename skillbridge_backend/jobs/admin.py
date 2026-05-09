# jobs/admin.py
from django.contrib import admin
from .models import Job


@admin.register(Job)
class JobAdmin(admin.ModelAdmin):
    list_display      = ['title', 'client', 'category', 'status', 'job_type', 'budget_min', 'budget_max', 'is_urgent', 'created_at']
    list_filter       = ['status', 'category', 'job_type', 'level', 'is_urgent']
    search_fields     = ['title', 'description', 'client__email']
    filter_horizontal = ['skills_required']
    readonly_fields   = ['created_at', 'updated_at']
    date_hierarchy    = 'created_at'