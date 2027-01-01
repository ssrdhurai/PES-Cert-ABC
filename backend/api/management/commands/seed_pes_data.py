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
            existing_map = {
                q.question_code: q for q in Question.objects.all()
            }
            to_create = []
            to_update = []

            for item in raw_questions:
                code = item["id"]
                existing = existing_map.get(code)
                if existing is None:
                    to_create.append(
                        Question(
                            question_code=code,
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
                    )
                else:
                    existing.category = item["category"]
                    existing.subject = item["subject"]
                    existing.chapter = item["chapter"]
                    existing.question_text = item["question"]
                    existing.options = item["options"]
                    existing.correct_index = item["correctIndex"]
                    existing.correct_answer = item["correctAnswerText"]
                    existing.explanation = item["explanation"]
                    existing.source_page = item.get("sourcePage")
                    to_update.append(existing)

            if to_create:
                Question.objects.bulk_create(to_create, batch_size=500)
            if to_update:
                Question.objects.bulk_update(
                    to_update,
                    [
                        "category",
                        "subject",
                        "chapter",
                        "question_text",
                        "options",
                        "correct_index",
                        "correct_answer",
                        "explanation",
                        "source_page",
                    ],
                    batch_size=500,
                )

            self.stdout.write(
                self.style.SUCCESS(
                    f"Questions synced: {len(to_create)} created, {len(to_update)} updated (total {Question.objects.count()})."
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
