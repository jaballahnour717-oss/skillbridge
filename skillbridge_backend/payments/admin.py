from django.contrib import admin
from .models import Payment

@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display    = ['reference', 'client', 'freelance', 'amount', 'platform_fee', 'method', 'status', 'created_at']
    list_filter     = ['status', 'method']
    search_fields   = ['reference', 'client__email', 'freelance__email']
    readonly_fields = ['reference', 'platform_fee', 'freelance_amount', 'created_at']