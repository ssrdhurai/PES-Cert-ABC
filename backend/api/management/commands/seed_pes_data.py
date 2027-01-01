import json
import secrets
from pathlib import Path
from django.contrib.auth.hashers import make_password
from django.core.management.base import BaseCommand
from api.models import AdminAccount, Cadet, Question


class Command(BaseCommand):
    help = "Idempotently seed PES MCQs from public/data/questions.json, plus demo Admin and Cadet accounts."

    def handle(self, *args, **options):
        # 1. Seed / Sync Questions from public/data/questions.json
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

        current_count = Question.objects.count()
        if current_count >= len(raw_questions):
            self.stdout.write(
                self.style.SUCCESS(
                    f"Questions already present ({current_count}); skipping JSON seed to preserve live edits."
                )
            )
        else:
            created_cnt = 0
            updated_cnt = 0
            for item in raw_questions:
                _, created = Question.objects.update_or_create(
                    question_code=item["id"],
                    defaults={
                        "category": item["category"],
                        "subject": item["subject"],
                        "chapter": item["chapter"],
                        "question_text": item["question"],
                        "options": item["options"],
                        "correct_index": item["correctIndex"],
                        "correct_answer": item["correctAnswerText"],
                        "explanation": item["explanation"],
                        "source_page": item.get("sourcePage"),
                    },
                )
                if created:
                    created_cnt += 1
                else:
                    updated_cnt += 1

            self.stdout.write(
                self.style.SUCCESS(
                    f"Questions synced: {created_cnt} created, {updated_cnt} updated (total {Question.objects.count()})."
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
        self.stdout.write(self.style.SUCCESS(f"Cadet accounts present: {Cadet.objects.count()}"))
