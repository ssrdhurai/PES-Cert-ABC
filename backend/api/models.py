from django.db import models


class Cadet(models.Model):
    regt_no = models.CharField(max_length=40, unique=True, db_index=True)
    name = models.CharField(max_length=120)
    institute_name = models.CharField(max_length=150, default="10 Telangana Bn NCC", db_index=True)
    unit = models.CharField(max_length=120, default="10 Telangana Bn NCC")
    pin_hash = models.CharField(max_length=255)
    token = models.CharField(max_length=64, unique=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    last_active = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.regt_no} - {self.name}"


class AdminAccount(models.Model):
    ROLE_CHOICES = [
        ("SUPER_ADMIN", "Super Admin"),
        ("ADMIN", "Admin"),
    ]
    username = models.CharField(max_length=60, unique=True, db_index=True)
    display_name = models.CharField(max_length=120, default="")
    password_hash = models.CharField(max_length=255)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES)
    is_active = models.BooleanField(default=True)
    token = models.CharField(max_length=64, unique=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def scope(self):
        return "ALL"

    def __str__(self):
        return f"{self.username} ({self.role})"


class Question(models.Model):
    CATEGORY_CHOICES = [
        ("PI", "PI"),
        ("ANO", "ANO"),
    ]
    question_code = models.CharField(max_length=60, unique=True, db_index=True)
    category = models.CharField(max_length=10, choices=CATEGORY_CHOICES, db_index=True)
    subject = models.CharField(max_length=150, db_index=True)
    chapter = models.CharField(max_length=255, db_index=True)
    question_text = models.TextField()
    options = models.JSONField()
    correct_index = models.IntegerField(default=0)
    correct_answer = models.TextField()
    explanation = models.TextField()
    source_page = models.IntegerField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return f"{self.question_code}: {self.question_text[:50]}"


class CadetAttempt(models.Model):
    cadet = models.ForeignKey(Cadet, on_delete=models.CASCADE, related_name="attempts")
    question = models.ForeignKey(Question, on_delete=models.CASCADE, related_name="attempts")
    category = models.CharField(max_length=10, db_index=True)
    subject = models.CharField(max_length=150, db_index=True)
    chapter = models.CharField(max_length=255, db_index=True)
    selected_option = models.IntegerField()
    is_correct = models.BooleanField()
    attempted_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        indexes = [
            models.Index(fields=["cadet", "category", "subject", "chapter"]),
        ]

    def __str__(self):
        return f"{self.cadet.regt_no} -> {self.question.question_code} ({self.is_correct})"


class ErrorReport(models.Model):
    STATUS_CHOICES = [
        ("OPEN", "Open"),
        ("RESOLVED", "Resolved"),
    ]
    question = models.ForeignKey(Question, on_delete=models.CASCADE, related_name="reports")
    reported_by_cadet = models.ForeignKey(
        Cadet, on_delete=models.SET_NULL, null=True, blank=True, related_name="reports"
    )
    issue_type = models.CharField(max_length=80)
    notes = models.TextField(blank=True, default="")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="OPEN", db_index=True)
    resolved_by = models.CharField(max_length=80, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    resolved_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]


class AuditLog(models.Model):
    actor = models.CharField(max_length=80)
    actor_role = models.CharField(max_length=20, default="ADMIN")
    action = models.CharField(max_length=50)
    target_id = models.CharField(max_length=80, blank=True, default="")
    details = models.TextField()
    timestamp = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-timestamp"]


class PortalSetting(models.Model):
    key = models.CharField(max_length=40, unique=True, default="default")
    center_logo_data = models.TextField(blank=True, default="")
    updated_by = models.CharField(max_length=80, blank=True, default="")
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"PortalSetting({self.key})"
