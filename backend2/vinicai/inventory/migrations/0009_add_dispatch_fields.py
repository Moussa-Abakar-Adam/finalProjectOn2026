# Generated migration to add dispatch and delivery tracking fields

from django.db import migrations, models
import django.utils.timezone

class Migration(migrations.Migration):

    dependencies = [
        ('inventory', '0008_alter_order_status'),
    ]

    operations = [
        migrations.AddField(
            model_name='order',
            name='dispatch_time',
            field=models.DateTimeField(null=True, blank=True, help_text="Time when order was dispatched from warehouse"),
        ),
        migrations.AddField(
            model_name='order',
            name='estimated_delivery_cost',
            field=models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True, help_text="AI estimated delivery cost"),
        ),
        migrations.AddField(
            model_name='order',
            name='vehicle_type',
            field=models.CharField(max_length=50, null=True, blank=True, help_text="AI selected vehicle type"),
        ),
        migrations.AddField(
            model_name='order',
            name='route_confidence',
            field=models.IntegerField(null=True, blank=True, help_text="AI route confidence score (0-100)"),
        ),
        migrations.AddField(
            model_name='order',
            name='customer_phone',
            field=models.CharField(max_length=20, null=True, blank=True),
        ),
    ]