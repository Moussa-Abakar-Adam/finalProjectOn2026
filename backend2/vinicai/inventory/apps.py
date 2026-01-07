from django.apps import AppConfig

class InventoryConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'inventory'

    def ready(self):
        # Register signals
        import inventory.signals
        
        # Start periodic tasks
        from .tasks import daily_inventory_analysis, check_expiring_materials
        from celery.schedules import crontab
        from celery import current_app as celery_app
        
        # Schedule daily tasks
        celery_app.add_periodic_task(
            crontab(hour=2, minute=0),  # Run daily at 2 AM
            daily_inventory_analysis.s(),
            name='daily-inventory-analysis'
        )
        
        celery_app.add_periodic_task(
            crontab(hour=3, minute=0),  # Run daily at 3 AM
            check_expiring_materials.s(),
            name='check-expiring-materials'
        )