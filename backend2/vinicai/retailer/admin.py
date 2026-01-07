from django.contrib import admin
from .models import RetailerOrder

@admin.register(RetailerOrder)
class RetailerOrderAdmin(admin.ModelAdmin):
    list_display = ['id', 'retailer', 'product', 'status', 'order_date']
    list_filter = ['status', 'order_date']
    search_fields = ['retailer__username', 'customer_name', 'customer_email']