# Generated migration for adding wine type fields

from django.db import migrations, models
from django.core.validators import MinValueValidator, MaxValueValidator

class Migration(migrations.Migration):

    dependencies = [
        ('production', '0003_vineyard_image'),
    ]

    operations = [
        migrations.AddField(
            model_name='fermentationbatch',
            name='wine_type',
            field=models.CharField(
                choices=[
                    ('red', 'Red Wine'),
                    ('white', 'White Wine'),
                    ('rose', 'Rosé Wine'),
                    ('sparkling', 'Sparkling Wine'),
                ],
                default='red',
                max_length=10
            ),
        ),
        migrations.AddField(
            model_name='fermentationbatch',
            name='grape_variety',
            field=models.CharField(blank=True, max_length=50),
        ),
        migrations.AddField(
            model_name='fermentationreading',
            name='ph_level',
            field=models.FloatField(
                blank=True,
                null=True,
                validators=[
                    MinValueValidator(0),
                    MaxValueValidator(14)
                ]
            ),
        ),
        migrations.AddField(
            model_name='fermentationreading',
            name='alcohol_content',
            field=models.FloatField(
                blank=True,
                null=True,
                validators=[
                    MinValueValidator(0),
                    MaxValueValidator(20)
                ]
            ),
        ),
        migrations.AddField(
            model_name='fermentationreading',
            name='compliance_status',
            field=models.CharField(default='pending', max_length=20),
        ),
    ]