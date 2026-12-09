from django.urls import path
from api import views

urlpatterns = [
    # Cadet auth & practice
    path("cadet/register", views.cadet_register),
    path("cadet/login", views.cadet_login),
    path("cadet/attempts", views.record_cadet_attempt),
    path("cadet/progress", views.cadet_progress),
    path("cadet/resume", views.cadet_resume),

    # Questions, Reports & Branding
    path("questions", views.list_questions),
    path("reports", views.submit_error_report),
    path("settings/logo", views.get_center_logo),

    # Admin & Super Admin
    path("admin/login", views.admin_login),
    path("admin/settings/logo", views.update_center_logo),
    path("admin/progress", views.admin_cadet_progress),
    path("admin/progress/clear", views.admin_clear_cadet_progress),
    path("admin/progress/export-csv", views.admin_export_progress_csv),
    path("admin/cadets/<int:cadet_id>/clear", views.admin_clear_single_cadet),
    path("admin/questions", views.admin_create_question),
    path("admin/questions/<str:question_code>", views.admin_modify_question),
    path("admin/reports", views.admin_list_reports),
    path("admin/reports/<int:report_id>", views.admin_resolve_report),
    path("admin/audit-logs", views.admin_audit_logs),
    path("admin/users", views.admin_users),
    path("admin/users/<int:user_id>", views.admin_modify_user),
]
