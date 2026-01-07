# Generated manually to fix admin role issues

from django.db import migrations

def fix_admin_roles(apps, schema_editor):
    CustomUser = apps.get_model('users', 'CustomUser')
    
    # Find users who are admin but not the permanent admin
    admin_users = CustomUser.objects.filter(role='admin').exclude(email='abakarm974@gmail.com')
    
    for user in admin_users:
        # If they don't have an original_role and no admin_expiry, they might be incorrectly set
        if not user.original_role and not user.admin_expiry:
            # Set them back to viewer as default
            user.role = 'viewer'
            user.save()
            print(f"Fixed user {user.username} - reverted from admin to viewer")

def reverse_fix_admin_roles(apps, schema_editor):
    # This is irreversible, so we do nothing
    pass

class Migration(migrations.Migration):

    dependencies = [
        ('users', '0003_customuser_original_role'),
    ]

    operations = [
        migrations.RunPython(fix_admin_roles, reverse_fix_admin_roles),
    ]