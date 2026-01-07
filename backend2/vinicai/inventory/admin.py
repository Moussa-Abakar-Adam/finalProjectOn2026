from .models import Order, SupplierDelivery, DistributionRoute
from django.contrib import admin
from .models import Supplier, RawMaterialType, RawMaterial, WineProduct, StockAlert, InventoryTransaction

@admin.register(Supplier)
class SupplierAdmin(admin.ModelAdmin):
    list_display = ('name', 'contact_person', 'email', 'phone')
    search_fields = ('name', 'contact_person')

@admin.register(RawMaterialType)
class RawMaterialTypeAdmin(admin.ModelAdmin):
    list_display = ('name', 'unit')

@admin.register(RawMaterial)
class RawMaterialAdmin(admin.ModelAdmin):
    list_display = ('material_type', 'supplier', 'quantity', 'unit_cost', 'received_date')
    list_filter = ('material_type', 'supplier')
    
@admin.register(WineProduct)
class WineProductAdmin(admin.ModelAdmin):
    list_display = ('name', 'wine_type', 'vintage', 'quantity', 'unit_price')
    list_filter = ('wine_type', 'vintage')
    
@admin.register(StockAlert)
class StockAlertAdmin(admin.ModelAdmin):
    list_display = ('get_item', 'alert_type', 'created_at', 'resolved')
    list_filter = ('alert_type', 'resolved')
    
    def get_item(self, obj):
        return obj.material or obj.product
    
@admin.register(InventoryTransaction)
class InventoryTransactionAdmin(admin.ModelAdmin):
    list_display = ('transaction_type', 'get_item', 'quantity', 'transaction_date')
    list_filter = ('transaction_type', 'transaction_date')
    
    def get_item(self, obj):
        return obj.material or obj.product

admin.site.register(Order)
admin.site.register(SupplierDelivery)
admin.site.register(DistributionRoute)