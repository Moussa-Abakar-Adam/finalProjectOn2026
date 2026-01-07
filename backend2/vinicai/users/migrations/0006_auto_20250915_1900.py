from django.db import migrations

def fix_reset_token_used(apps, schema_editor):
    """Add default value for reset_token_used field if it exists"""
    db_alias = schema_editor.connection.alias
    
    # Check if the column exists and add default if needed
    with schema_editor.connection.cursor() as cursor:
        cursor.execute("""
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name='users_customuser' AND column_name='reset_token_used'
        """)
        if cursor.fetchone():
            # Column exists, set default value for null entries
            cursor.execute("""
                UPDATE users_customuser 
                SET reset_token_used = false 
                WHERE reset_token_used IS NULL
            """)
            # Add NOT NULL constraint with default
            cursor.execute("""
                ALTER TABLE users_customuser 
                ALTER COLUMN reset_token_used SET DEFAULT false
            """)

class Migration(migrations.Migration):

    dependencies = [
        ('users', '0005_alter_customuser_original_role_alter_customuser_role'),
    ]

    operations = [
        migrations.RunPython(fix_reset_token_used, migrations.RunPython.noop),
    ]