# Generated migration for adding expiration_date to WineProduct

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('inventory', '0009_add_dispatch_fields'),
    ]

    operations = [
        migrations.AddField(
            model_name='wineproduct',
            name='expiration_date',
            field=models.DateField(blank=True, null=True),
        ),
    ]