import json
import secrets
from pathlib import Path
from django.contrib.auth.hashers import make_password
from django.core.management.base import BaseCommand
from api.models import AdminAccount, Cadet, Question


class Command(BaseCommand):
    help = "Idempotently seed PES MCQs from public/data/questions.json, plus demo Admin and Cadet accounts."

    def handle(self, *args, **options):
        # 1. Seed Questions (only on initial empty DB so live online edits/deletions are preserved)
        if Question.objects.exists():
            self.stdout.write(
                self.style.SUCCESS(
                    f"Questions already present ({Question.objects.count()}); skipping JSON seed to preserve live edits."
                )
            )
        else:
            candidates = [
                Path(__file__).resolve().parents[4] / "public" / "data" / "questions.json",
                Path(__file__).resolve().parents[3] / "public" / "data" / "questions.json",
            ]
            json_path = next((p for p in candidates if p.exists()), None)
            if not json_path:
                self.stderr.write(self.style.ERROR("Could not locate public/data/questions.json"))
                return

            with open(json_path, "r", encoding="utf-8") as f:
                raw_questions = json.load(f)

            to_create = [
                Question(
                    question_code=item["id"],
                    category=item["category"],
                    subject=item["subject"],
                    chapter=item["chapter"],
                    question_text=item["question"],
                    options=item["options"],
                    correct_index=item["correctIndex"],
                    correct_answer=item["correctAnswerText"],
                    explanation=item["explanation"],
                    source_page=item.get("sourcePage"),
                )
                for item in raw_questions
            ]

            if to_create:
                Question.objects.bulk_create(to_create, batch_size=500)

            self.stdout.write(
                self.style.SUCCESS(
                    f"Questions seeded: {len(to_create)} created (total {Question.objects.count()})."
                )
            )

        # 2. Seed Admin Accounts (Unified ADMIN + SUPER_ADMIN)
        AdminAccount.objects.filter(role__in=["PI_ADMIN", "ANO_ADMIN"]).update(role="ADMIN")
        admins = [
            ("superadmin", "Unit HQ (Super Admin)", "SuperAdmin@10T", "SUPER_ADMIN"),
            ("admin", "Unit Training Staff (Admin)", "Admin@10T", "ADMIN"),
        ]
        for username, display_name, password, role in admins:
            if not AdminAccount.objects.filter(username=username).exists():
                AdminAccount.objects.create(
                    username=username,
                    display_name=display_name,
                    password_hash=make_password(password),
                    role=role,
                    is_active=True,
                    token=secrets.token_hex(24),
                )
        self.stdout.write(self.style.SUCCESS(f"Admin accounts ready: {AdminAccount.objects.count()}"))

        # 3. Seed Demo Cadet Accounts
        cadets = [
            ("TS2026SDA1001", "Cdt. Arjun Reddy", "Kakatiya University, Warangal", "10 Telangana Bn NCC", "1234"),
            ("TS2026SWA1002", "Cdt. Priya Sharma", "NIT Warangal", "10 Telangana Bn NCC", "5678"),
        ]
        for regt_no, name, institute_name, unit, pin in cadets:
            cadet, created = Cadet.objects.get_or_create(
                regt_no=regt_no,
                defaults={
                    "name": name,
                    "institute_name": institute_name,
                    "unit": unit,
                    "pin_hash": make_password(pin),
                    "token": secrets.token_hex(24),
                },
            )
            if not created and cadet.institute_name == "10 Telangana Bn NCC":
                cadet.institute_name = institute_name
                cadet.save(update_fields=["institute_name"])
        self.stdout.write(self.style.SUCCESS(f"Cadet accounts ready: {Cadet.objects.count()}"))
