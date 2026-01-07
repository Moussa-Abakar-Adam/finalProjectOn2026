from django.db.models.signals import post_save
from django.dispatch import receiver
from django.core.mail import send_mail
from django.conf import settings
from .models import CustomUser
from django.contrib.auth.models import Group

@receiver(post_save, sender=CustomUser)
def handle_new_user(sender, instance, created, **kwargs):
    if created and not instance.is_superuser:
        # Send approval email to admins
        if instance.role != 'customer':
            admins = CustomUser.objects.filter(role='admin', is_active=True)
            admin_emails = [admin.email for admin in admins]
            
            if admin_emails:
                try:
                    send_mail(
                        'New User Approval Required',
                        f'A new user {instance.username} ({instance.email}) has registered and requires approval.',
                        settings.DEFAULT_FROM_EMAIL,
                        admin_emails,
                        fail_silently=False,
                    )
                except Exception as e:
                    # Log email sending error
                    print(f"Failed to send approval email: {e}")