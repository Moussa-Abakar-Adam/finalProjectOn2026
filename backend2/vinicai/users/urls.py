# users/urls.py
from django.urls import path
from . import views
from rest_framework_simplejwt.views import TokenRefreshView

urlpatterns = [
    path('signup/', views.SignupView.as_view(), name='signup'),
    path('login/', views.CustomTokenObtainPairView.as_view(), name='login'), 
    path('token/', views.CustomTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    
    # New endpoint for current user
    path('me/', views.CurrentUserView.as_view(), name='current-user'),

    # Password reset endpoints
    path('password_reset/', views.PasswordResetRequestView.as_view(), name='password_reset'),
    path('password_reset/confirm/', views.PasswordResetConfirmView.as_view(), name='password_reset_confirm'),

    # User CRUD
    path('', views.UserViewSet.as_view({'get': 'list', 'post': 'create'}), name='user-list'),
    path('<int:pk>/', views.UserViewSet.as_view({'get': 'retrieve', 'put': 'update', 'delete': 'destroy'}), name='user-detail'),

    # Admin endpoints
    path('admin/pending-users/', views.UserViewSet.as_view({'get': 'pending_users'}), name='pending-users'),
    path('admin/approve-user/<int:pk>/', views.UserViewSet.as_view({'post': 'approve_user'}), name='approve-user'),
    path('admin/reject-user/<int:pk>/', views.UserViewSet.as_view({'post': 'reject_user'}), name='reject-user'),
    path('admin/all-users/', views.UserViewSet.as_view({'get': 'all_users'}), name='all-users'),
    path('admin/update-role/<int:pk>/', views.UserViewSet.as_view({'put': 'update_role'}), name='update-role'),
    path('admin/update-approval/<int:pk>/', views.UserViewSet.as_view({'put': 'update_approval'}), name='update-approval'),
    path('admin/update-status/<int:pk>/', views.UserViewSet.as_view({'put': 'update_status'}), name='update-status'),
    path('admin/update-permissions/<int:pk>/', views.UserViewSet.as_view({'put': 'update_permissions'}), name='update-permissions'),
    path('admin/assign-admin/<int:pk>/', views.UserViewSet.as_view({'put': 'assign_admin'}), name='assign-admin'),
    path('admin/revoke-admin/<int:pk>/', views.UserViewSet.as_view({'put': 'revoke_admin'}), name='revoke-admin'),
    path('admin/check-status/<int:pk>/', views.UserViewSet.as_view({'get': 'check_admin_status'}), name='check-admin-status'),
    path('stats/', views.UserViewSet.as_view({'get': 'stats'}), name='user-stats'),
]
