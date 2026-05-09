from django.contrib import admin
from .models import Review

@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display    = ['client', 'freelance', 'job', 'rating', 'created_at']
    list_filter     = ['rating']
    search_fields   = ['client__email', 'freelance__email']
    readonly_fields = ['created_at', 'rating']