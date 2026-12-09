import csv
import secrets
from collections import defaultdict
from django.contrib.auth.hashers import check_password, make_password
from django.db.models import Q
from django.http import HttpResponse
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from api.auth import get_authenticated_admin, get_authenticated_cadet
from api.models import AdminAccount, AuditLog, Cadet, CadetAttempt, ErrorReport, PortalSetting, Question


def _calc_accuracy(correct: int, attempted: int) -> float:
    if attempted == 0:
        return 0.0
    return round((correct / attempted) * 100, 1)


def _serialize_question(q: Question) -> dict:
    return {
        "id": q.question_code,
        "category": q.category,
        "subject": q.subject,
        "chapter": q.chapter,
        "question": q.question_text,
        "options": q.options,
        "correctIndex": q.correct_index,
        "correctAnswerText": q.correct_answer,
        "explanation": q.explanation,
        "sourcePage": q.source_page,
    }


def _aggregate_cadet_progress(attempts_qs):
    """Aggregate Overall, Subject-wise, and Chapter-wise stats from a CadetAttempt queryset."""
    total_attempted = 0
    total_correct = 0

    subj_map = defaultdict(lambda: {"attempted": 0, "correct": 0, "category": ""})
    chap_map = defaultdict(lambda: {"attempted": 0, "correct": 0, "category": "", "subject": ""})

    for att in attempts_qs.values("category", "subject", "chapter", "is_correct"):
        total_attempted += 1
        is_ok = 1 if att["is_correct"] else 0
        total_correct += is_ok

        s_key = (att["category"], att["subject"])
        subj_map[s_key]["category"] = att["category"]
        subj_map[s_key]["attempted"] += 1
        subj_map[s_key]["correct"] += is_ok

        c_key = (att["category"], att["subject"], att["chapter"])
        chap_map[c_key]["category"] = att["category"]
        chap_map[c_key]["subject"] = att["subject"]
        chap_map[c_key]["attempted"] += 1
        chap_map[c_key]["correct"] += is_ok

    subjects = [
        {
            "category": val["category"],
            "subject": subj,
            "attempted": val["attempted"],
            "correct": val["correct"],
            "accuracy": _calc_accuracy(val["correct"], val["attempted"]),
        }
        for (_cat, subj), val in sorted(subj_map.items(), key=lambda x: (x[0][0], x[0][1]))
    ]

    chapters = [
        {
            "category": val["category"],
            "subject": val["subject"],
            "chapter": chap,
            "attempted": val["attempted"],
            "correct": val["correct"],
            "accuracy": _calc_accuracy(val["correct"], val["attempted"]),
        }
        for (_cat, _subj, chap), val in sorted(
            chap_map.items(), key=lambda x: (x[0][0], x[0][1], x[0][2])
        )
    ]

    return {
        "overall": {
            "attempted": total_attempted,
            "correct": total_correct,
            "accuracy": _calc_accuracy(total_correct, total_attempted),
        },
        "subjects": subjects,
        "chapters": chapters,
    }


# ============================================================================
# CADET AUTHENTICATION & PRACTICE
# ============================================================================

@api_view(["POST"])
def cadet_register(request):
    regt_no = (request.data.get("regtNo") or "").strip().upper()
    name = (request.data.get("name") or "").strip()
    institute_name = (request.data.get("instituteName") or request.data.get("institute_name") or "").strip()
    unit = (request.data.get("unit") or "10 Telangana Bn NCC").strip() or "10 Telangana Bn NCC"
    pin = str(request.data.get("pin") or "").strip()

    if not regt_no or not name or not institute_name or len(pin) < 4:
        return Response(
            {"error": "Regimental No., Cadet Name, Institute Name, and a 4+ character PIN are required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if Cadet.objects.filter(regt_no=regt_no).exists():
        return Response(
            {"error": f"Cadet ID '{regt_no}' is already registered. Please sign in instead."},
            status=status.HTTP_409_CONFLICT,
        )

    cadet = Cadet.objects.create(
        regt_no=regt_no,
        name=name,
        institute_name=institute_name,
        unit=unit,
        pin_hash=make_password(pin),
        token=secrets.token_hex(24),
    )

    return Response(
        {
            "token": cadet.token,
            "cadet": {
                "id": cadet.id,
                "regtNo": cadet.regt_no,
                "name": cadet.name,
                "instituteName": cadet.institute_name,
                "unit": cadet.unit,
                "lastActive": cadet.last_active.isoformat(),
            },
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["POST"])
def cadet_login(request):
    regt_no = (request.data.get("regtNo") or "").strip().upper()
    pin = str(request.data.get("pin") or "").strip()
    institute_name = (request.data.get("instituteName") or request.data.get("institute_name") or "").strip()

    if not regt_no or not pin:
        return Response(
            {"error": "Regimental No. and PIN are required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    cadet = Cadet.objects.filter(regt_no=regt_no).first()
    if not cadet or not check_password(pin, cadet.pin_hash):
        return Response(
            {"error": "Invalid Regimental No. or PIN."},
            status=status.HTTP_401_UNAUTHORIZED,
        )

    update_fields = ["last_active"]
    if institute_name:
        cadet.institute_name = institute_name
        update_fields.append("institute_name")
    cadet.last_active = timezone.now()
    cadet.save(update_fields=update_fields)

    last_attempt = (
        CadetAttempt.objects.filter(cadet=cadet)
        .select_related("question")
        .order_by("-attempted_at", "-id")
        .first()
    )

    return Response(
        {
            "token": cadet.token,
            "cadet": {
                "id": cadet.id,
                "regtNo": cadet.regt_no,
                "name": cadet.name,
                "instituteName": cadet.institute_name,
                "unit": cadet.unit,
                "lastActive": cadet.last_active.isoformat(),
            },
            "lastAttempt": (
                {
                    "questionId": last_attempt.question.question_code,
                    "category": last_attempt.category,
                    "subject": last_attempt.subject,
                    "chapter": last_attempt.chapter,
                    "selectedIndex": last_attempt.selected_option,
                    "isCorrect": last_attempt.is_correct,
                }
                if last_attempt
                else None
            ),
        }
    )


@api_view(["GET"])
def cadet_resume(request):
    cadet = get_authenticated_cadet(request)
    if not cadet:
        return Response({"error": "Cadet authentication required."}, status=status.HTTP_401_UNAUTHORIZED)

    last_attempt = (
        CadetAttempt.objects.filter(cadet=cadet)
        .select_related("question")
        .order_by("-attempted_at", "-id")
        .first()
    )
    return Response(
        {
            "lastAttempt": (
                {
                    "questionId": last_attempt.question.question_code,
                    "category": last_attempt.category,
                    "subject": last_attempt.subject,
                    "chapter": last_attempt.chapter,
                    "selectedIndex": last_attempt.selected_option,
                    "isCorrect": last_attempt.is_correct,
                }
                if last_attempt
                else None
            )
        }
    )


@api_view(["GET"])
def list_questions(request):
    qs = Question.objects.all()
    category = request.query_params.get("category")
    subject = request.query_params.get("subject")
    chapter = request.query_params.get("chapter")
    keyword = (request.query_params.get("q") or "").strip()

    if category in ("PI", "ANO"):
        qs = qs.filter(category=category)
    if subject:
        qs = qs.filter(subject=subject)
    if chapter:
        qs = qs.filter(chapter=chapter)
    if keyword:
        for tok in keyword.split():
            qs = qs.filter(
                Q(question_text__icontains=tok)
                | Q(explanation__icontains=tok)
                | Q(subject__icontains=tok)
                | Q(chapter__icontains=tok)
            )

    return Response([_serialize_question(q) for q in qs])


@api_view(["POST"])
def record_cadet_attempt(request):
    cadet = get_authenticated_cadet(request)
    if not cadet:
        return Response({"error": "Cadet authentication required."}, status=status.HTTP_401_UNAUTHORIZED)

    question_code = (request.data.get("questionId") or "").strip()
    selected_option = request.data.get("selectedIndex")

    if not question_code or selected_option is None:
        return Response({"error": "questionId and selectedIndex are required."}, status=status.HTTP_400_BAD_REQUEST)

    question = Question.objects.filter(question_code=question_code).first()
    if not question:
        return Response({"error": "Question not found."}, status=status.HTTP_404_NOT_FOUND)

    is_correct = int(selected_option) == question.correct_index

    attempt = CadetAttempt.objects.create(
        cadet=cadet,
        question=question,
        category=question.category,
        subject=question.subject,
        chapter=question.chapter,
        selected_option=int(selected_option),
        is_correct=is_correct,
    )
    cadet.last_active = timezone.now()
    cadet.save(update_fields=["last_active"])

    return Response(
        {
            "attemptId": attempt.id,
            "questionId": question.question_code,
            "isCorrect": is_correct,
            "correctIndex": question.correct_index,
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["GET"])
def cadet_progress(request):
    cadet = get_authenticated_cadet(request)
    if not cadet:
        return Response({"error": "Cadet authentication required."}, status=status.HTTP_401_UNAUTHORIZED)

    attempts = CadetAttempt.objects.filter(cadet=cadet)
    agg = _aggregate_cadet_progress(attempts)
    return Response(
        {
            "cadet": {
                "regtNo": cadet.regt_no,
                "name": cadet.name,
                "instituteName": cadet.institute_name,
                "unit": cadet.unit,
                "lastActive": cadet.last_active.isoformat(),
            },
            **agg,
        }
    )


# ============================================================================
# ERROR REPORTS (CADET -> ADMIN)
# ============================================================================

@api_view(["POST"])
def submit_error_report(request):
    cadet = get_authenticated_cadet(request)
    question_code = (request.data.get("questionId") or "").strip()
    issue_type = (request.data.get("issueType") or "Other").strip()
    notes = (request.data.get("notes") or "").strip()

    question = Question.objects.filter(question_code=question_code).first()
    if not question:
        return Response({"error": "Question not found."}, status=status.HTTP_404_NOT_FOUND)

    report = ErrorReport.objects.create(
        question=question,
        reported_by_cadet=cadet,
        issue_type=issue_type,
        notes=notes,
    )

    return Response(
        {
            "id": str(report.id),
            "questionId": question.question_code,
            "status": "open",
            "createdAt": report.created_at.isoformat(),
        },
        status=status.HTTP_201_CREATED,
    )


# ============================================================================
# ADMIN & SUPER ADMIN ENDPOINTS
# ============================================================================

@api_view(["POST"])
def admin_login(request):
    username = (request.data.get("username") or "").strip().lower()
    password = request.data.get("password") or ""

    admin = AdminAccount.objects.filter(username=username).first()
    if not admin or not check_password(password, admin.password_hash):
        return Response({"error": "Invalid username or password."}, status=status.HTTP_401_UNAUTHORIZED)
    if not admin.is_active:
        return Response(
            {"error": "This admin account has been deactivated by Super Admin."},
            status=status.HTTP_403_FORBIDDEN,
        )

    role_out = "super_admin" if admin.role == "SUPER_ADMIN" else "admin"
    return Response(
        {
            "token": admin.token,
            "session": {
                "userId": str(admin.id),
                "username": admin.username,
                "displayName": admin.display_name or admin.username,
                "role": role_out,
                "scope": admin.scope,
                "loginAt": int(timezone.now().timestamp() * 1000),
            },
        }
    )


def _scoped_attempts_for_admin(
    category_filter: str = "",
    subject_filter: str = "",
    chapter_filter: str = "",
):
    qs = CadetAttempt.objects.all()
    if category_filter in ("PI", "ANO"):
        qs = qs.filter(category=category_filter)
    if subject_filter and subject_filter != "ALL":
        qs = qs.filter(subject=subject_filter)
    if chapter_filter and chapter_filter != "ALL":
        qs = qs.filter(chapter=chapter_filter)
    return qs


@api_view(["GET"])
def admin_cadet_progress(request):
    admin = get_authenticated_admin(request)
    if not admin:
        return Response({"error": "Admin authentication required."}, status=status.HTTP_401_UNAUTHORIZED)

    search = (request.query_params.get("search") or "").strip()
    institute_filter = (request.query_params.get("institute") or "").strip()
    category_filter = (request.query_params.get("category") or "").strip().upper()
    subject_filter = (request.query_params.get("subject") or "").strip()
    chapter_filter = (request.query_params.get("chapter") or "").strip()

    cadets = Cadet.objects.all().order_by("-last_active")
    if search:
        cadets = cadets.filter(
            Q(name__icontains=search)
            | Q(regt_no__icontains=search)
            | Q(institute_name__icontains=search)
        )
    if institute_filter and institute_filter != "ALL":
        cadets = cadets.filter(institute_name__icontains=institute_filter)

    results = []
    for c in cadets:
        attempts = _scoped_attempts_for_admin(category_filter, subject_filter, chapter_filter).filter(cadet=c)
        agg = _aggregate_cadet_progress(attempts)
        has_topic_filter = (
            category_filter in ("PI", "ANO")
            or (subject_filter and subject_filter != "ALL")
            or (chapter_filter and chapter_filter != "ALL")
        )
        if has_topic_filter and agg["overall"]["attempted"] == 0:
            continue
        inst_name = (c.institute_name or "").strip() or "Unassigned Institute"
        results.append(
            {
                "id": c.id,
                "regtNo": c.regt_no,
                "name": c.name,
                "instituteName": inst_name,
                "unit": c.unit,
                "lastActive": c.last_active.isoformat(),
                **agg,
            }
        )

    # Group by institute_name for accordion summaries
    inst_map = defaultdict(list)
    for row in results:
        inst_map[row["instituteName"]].append(row)

    institutes = []
    for inst_name, members in sorted(inst_map.items(), key=lambda x: x[0].lower()):
        comb_attempted = sum(m["overall"]["attempted"] for m in members)
        comb_correct = sum(m["overall"]["correct"] for m in members)
        institutes.append(
            {
                "instituteName": inst_name,
                "totalCadets": len(members),
                "attempted": comb_attempted,
                "correct": comb_correct,
                "accuracy": _calc_accuracy(comb_correct, comb_attempted),
                "cadets": members,
            }
        )

    return Response({"scope": "ALL", "cadets": results, "institutes": institutes})


@api_view(["POST"])
def admin_clear_cadet_progress(request):
    admin = get_authenticated_admin(request)
    if not admin:
        return Response({"error": "Admin authentication required."}, status=status.HTTP_401_UNAUTHORIZED)
    if admin.role != "SUPER_ADMIN":
        return Response(
            {"error": "Only Super Admin can perform bulk reset or delete all cadet accounts."},
            status=status.HTTP_403_FORBIDDEN,
        )

    mode = (request.data.get("mode") or "full_accounts").strip()
    if mode not in ("progress_only", "full_accounts"):
        return Response({"error": "Invalid mode."}, status=status.HTTP_400_BAD_REQUEST)

    attempts_deleted, _ = CadetAttempt.objects.all().delete()
    cadets_deleted = 0
    if mode == "full_accounts":
        cadets_deleted, _ = Cadet.objects.all().delete()

    AuditLog.objects.create(
        actor=admin.username,
        actor_role=admin.role,
        action="CLEAR_ALL_PROGRESS" if mode == "progress_only" else "DELETE_ALL_CADETS",
        target_id="all_cadets",
        details=(
            f"Cleared {attempts_deleted} attempt records (all cadet accounts retained)"
            if mode == "progress_only"
            else f"Deleted {cadets_deleted} cadet accounts and {attempts_deleted} attempt records"
        ),
    )

    return Response(
        {
            "mode": mode,
            "cadetsDeleted": cadets_deleted,
            "attemptsDeleted": attempts_deleted,
        }
    )


@api_view(["POST"])
def admin_clear_single_cadet(request, cadet_id):
    admin = get_authenticated_admin(request)
    if not admin:
        return Response({"error": "Admin authentication required."}, status=status.HTTP_401_UNAUTHORIZED)

    cadet = Cadet.objects.filter(id=cadet_id).first()
    if not cadet:
        return Response({"error": "Cadet not found."}, status=status.HTTP_404_NOT_FOUND)

    mode = (request.data.get("mode") or "progress_only").strip()
    if mode not in ("progress_only", "full_account"):
        return Response({"error": "Invalid mode."}, status=status.HTTP_400_BAD_REQUEST)

    regt_no = cadet.regt_no
    cadet_name = cadet.name
    attempts_deleted, _ = CadetAttempt.objects.filter(cadet=cadet).delete()

    if mode == "full_account":
        cadet.delete()

    AuditLog.objects.create(
        actor=admin.username,
        actor_role=admin.role,
        action="CLEAR_CADET_PROGRESS" if mode == "progress_only" else "DELETE_CADET_ACCOUNT",
        target_id=regt_no,
        details=(
            f"Cleared {attempts_deleted} attempts for {cadet_name} ({regt_no}); account & credentials retained"
            if mode == "progress_only"
            else f"Deleted cadet account {cadet_name} ({regt_no}) and {attempts_deleted} attempts"
        ),
    )

    return Response(
        {
            "mode": mode,
            "regtNo": regt_no,
            "attemptsDeleted": attempts_deleted,
            "accountDeleted": mode == "full_account",
        }
    )


@api_view(["GET"])
def admin_export_progress_csv(request):
    admin = get_authenticated_admin(request)
    if not admin:
        return Response({"error": "Admin authentication required."}, status=status.HTTP_401_UNAUTHORIZED)

    search = (request.query_params.get("search") or "").strip()
    institute_filter = (request.query_params.get("institute") or "").strip()
    category_filter = (request.query_params.get("category") or "").strip().upper()
    subject_filter = (request.query_params.get("subject") or "").strip()
    chapter_filter = (request.query_params.get("chapter") or "").strip()

    cadets = Cadet.objects.all().order_by("regt_no")
    if search:
        cadets = cadets.filter(
            Q(name__icontains=search)
            | Q(regt_no__icontains=search)
            | Q(institute_name__icontains=search)
        )
    if institute_filter and institute_filter != "ALL":
        cadets = cadets.filter(institute_name__icontains=institute_filter)

    response = HttpResponse(content_type="text/csv")
    response["Content-Disposition"] = 'attachment; filename="pes_cadet_progress.csv"'

    writer = csv.writer(response)
    writer.writerow(
        [
            "Regimental No",
            "Cadet Name",
            "Institute Name",
            "Unit",
            "Category",
            "Subject",
            "Chapter",
            "Attempted",
            "Correct",
            "Accuracy %",
            "Last Active",
        ]
    )

    for c in cadets:
        attempts = _scoped_attempts_for_admin(category_filter, subject_filter, chapter_filter).filter(cadet=c)
        agg = _aggregate_cadet_progress(attempts)
        if not agg["chapters"]:
            if not subject_filter and not chapter_filter and category_filter not in ("PI", "ANO"):
                writer.writerow(
                    [
                        c.regt_no,
                        c.name,
                        c.institute_name,
                        c.unit,
                        "ALL",
                        "All",
                        "All",
                        0,
                        0,
                        "0.0",
                        c.last_active.isoformat(),
                    ]
                )
        else:
            for ch in agg["chapters"]:
                writer.writerow(
                    [
                        c.regt_no,
                        c.name,
                        c.institute_name,
                        c.unit,
                        ch["category"],
                        ch["subject"],
                        ch["chapter"],
                        ch["attempted"],
                        ch["correct"],
                        ch["accuracy"],
                        c.last_active.isoformat(),
                    ]
                )

    return response


@api_view(["POST"])
def admin_create_question(request):
    admin = get_authenticated_admin(request)
    if not admin:
        return Response({"error": "Admin authentication required."}, status=status.HTTP_401_UNAUTHORIZED)
    if admin.role != "SUPER_ADMIN":
        return Response(
            {"error": "Only Super Admin can add or modify questions."},
            status=status.HTTP_403_FORBIDDEN,
        )

    cat = request.data.get("category")

    code = (request.data.get("id") or f"{cat}-CUSTOM-{int(timezone.now().timestamp())}").strip()
    q = Question.objects.create(
        question_code=code,
        category=cat,
        subject=request.data.get("subject", "").strip(),
        chapter=request.data.get("chapter", "").strip(),
        question_text=request.data.get("question", "").strip(),
        options=request.data.get("options", []),
        correct_index=int(request.data.get("correctIndex", 0)),
        correct_answer=request.data.get("correctAnswerText", "").strip(),
        explanation=request.data.get("explanation", "").strip(),
    )

    AuditLog.objects.create(
        actor=admin.username,
        actor_role=admin.role,
        action="CREATE_MCQ",
        target_id=q.question_code,
        details=f"Created MCQ in {q.category} > {q.subject} > {q.chapter}",
    )

    return Response(_serialize_question(q), status=status.HTTP_201_CREATED)


@api_view(["PUT", "PATCH", "DELETE"])
def admin_modify_question(request, question_code):
    admin = get_authenticated_admin(request)
    if not admin:
        return Response({"error": "Admin authentication required."}, status=status.HTTP_401_UNAUTHORIZED)
    if admin.role != "SUPER_ADMIN":
        return Response(
            {"error": "Only Super Admin can edit or delete questions."},
            status=status.HTTP_403_FORBIDDEN,
        )

    q = Question.objects.filter(question_code=question_code).first()
    if not q:
        return Response({"error": "Question not found."}, status=status.HTTP_404_NOT_FOUND)

    if request.method == "DELETE":
        AuditLog.objects.create(
            actor=admin.username,
            actor_role=admin.role,
            action="DELETE_MCQ",
            target_id=q.question_code,
            details=f"Deleted MCQ \"{q.question_text[:60]}...\" from {q.category} > {q.subject}",
        )
        q.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    q.category = request.data.get("category", q.category)
    q.subject = request.data.get("subject", q.subject).strip()
    q.chapter = request.data.get("chapter", q.chapter).strip()
    q.question_text = request.data.get("question", q.question_text).strip()
    q.options = request.data.get("options", q.options)
    q.correct_index = int(request.data.get("correctIndex", q.correct_index))
    q.correct_answer = request.data.get("correctAnswerText", q.correct_answer).strip()
    q.explanation = request.data.get("explanation", q.explanation).strip()
    q.save()

    AuditLog.objects.create(
        actor=admin.username,
        actor_role=admin.role,
        action="UPDATE_MCQ",
        target_id=q.question_code,
        details=f"Updated MCQ in {q.category} > {q.subject} > {q.chapter}",
    )
    return Response(_serialize_question(q))


@api_view(["GET"])
def admin_list_reports(request):
    admin = get_authenticated_admin(request)
    if not admin:
        return Response({"error": "Admin authentication required."}, status=status.HTTP_401_UNAUTHORIZED)

    qs = ErrorReport.objects.select_related("question", "reported_by_cadet").all()
    if admin.scope != "ALL":
        qs = qs.filter(question__category=admin.scope)

    data = [
        {
            "id": str(r.id),
            "questionId": r.question.question_code,
            "category": r.question.category,
            "subject": r.question.subject,
            "chapter": r.question.chapter,
            "questionPreview": r.question.question_text,
            "issueType": r.issue_type,
            "notes": r.notes,
            "status": r.status.lower(),
            "createdAt": r.created_at.isoformat(),
            "resolvedBy": r.resolved_by or None,
            "resolvedAt": r.resolved_at.isoformat() if r.resolved_at else None,
            "reportedBy": r.reported_by_cadet.regt_no if r.reported_by_cadet else None,
        }
        for r in qs
    ]
    return Response(data)


@api_view(["PATCH"])
def admin_resolve_report(request, report_id):
    admin = get_authenticated_admin(request)
    if not admin:
        return Response({"error": "Admin authentication required."}, status=status.HTTP_401_UNAUTHORIZED)
    if admin.role != "SUPER_ADMIN":
        return Response(
            {"error": "Only Super Admin can resolve flagged questions."},
            status=status.HTTP_403_FORBIDDEN,
        )

    report = ErrorReport.objects.select_related("question").filter(id=report_id).first()
    if not report:
        return Response({"error": "Report not found."}, status=status.HTTP_404_NOT_FOUND)

    report.status = "RESOLVED"
    report.resolved_by = admin.username
    report.resolved_at = timezone.now()
    report.save()

    AuditLog.objects.create(
        actor=admin.username,
        actor_role=admin.role,
        action="RESOLVE_REPORT",
        target_id=str(report.id),
        details=f"Resolved cadet report for {report.question.question_code} ({report.issue_type})",
    )
    return Response({"id": str(report.id), "status": "resolved", "resolvedBy": admin.username})


@api_view(["GET"])
def admin_audit_logs(request):
    admin = get_authenticated_admin(request)
    if not admin or admin.role != "SUPER_ADMIN":
        return Response({"error": "Super Admin access required."}, status=status.HTTP_403_FORBIDDEN)

    logs = AuditLog.objects.all()[:200]
    return Response(
        [
            {
                "id": str(l.id),
                "timestamp": l.timestamp.isoformat(),
                "actorUsername": l.actor,
                "actorRole": "super_admin" if l.actor_role == "SUPER_ADMIN" else "admin",
                "action": l.action,
                "targetId": l.target_id,
                "details": l.details,
            }
            for l in logs
        ]
    )


@api_view(["GET", "POST"])
def admin_users(request):
    admin = get_authenticated_admin(request)
    if not admin or admin.role != "SUPER_ADMIN":
        return Response({"error": "Super Admin access required."}, status=status.HTTP_403_FORBIDDEN)

    if request.method == "GET":
        users = AdminAccount.objects.all().order_by("id")
        return Response(
            [
                {
                    "id": str(u.id),
                    "username": u.username,
                    "displayName": u.display_name or u.username,
                    "role": "super_admin" if u.role == "SUPER_ADMIN" else "admin",
                    "scope": u.scope,
                    "active": u.is_active,
                    "createdAt": u.created_at.isoformat(),
                }
                for u in users
            ]
        )

    username = (request.data.get("username") or "").strip().lower()
    display_name = (request.data.get("displayName") or "").strip()
    password = request.data.get("password") or ""
    role = "ADMIN"

    if not username or not display_name or not password:
        return Response({"error": "All fields are required."}, status=status.HTTP_400_BAD_REQUEST)
    if AdminAccount.objects.filter(username=username).exists():
        return Response({"error": f"Username '{username}' already exists."}, status=status.HTTP_409_CONFLICT)

    new_user = AdminAccount.objects.create(
        username=username,
        display_name=display_name,
        password_hash=make_password(password),
        role=role,
        is_active=True,
        token=secrets.token_hex(24),
    )

    AuditLog.objects.create(
        actor=admin.username,
        actor_role=admin.role,
        action="CREATE_ADMIN",
        target_id=new_user.username,
        details=f"Provisioned Admin \"{new_user.display_name}\" (@{new_user.username})",
    )

    return Response(
        {
            "id": str(new_user.id),
            "username": new_user.username,
            "displayName": new_user.display_name,
            "role": "admin",
            "scope": new_user.scope,
            "active": new_user.is_active,
            "createdAt": new_user.created_at.isoformat(),
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["PATCH", "DELETE"])
def admin_modify_user(request, user_id):
    admin = get_authenticated_admin(request)
    if not admin or admin.role != "SUPER_ADMIN":
        return Response({"error": "Super Admin access required."}, status=status.HTTP_403_FORBIDDEN)

    target = AdminAccount.objects.filter(id=user_id).first()
    if not target or target.role == "SUPER_ADMIN":
        return Response({"error": "Cannot modify Super Admin or unknown user."}, status=status.HTTP_400_BAD_REQUEST)

    if request.method == "DELETE":
        AuditLog.objects.create(
            actor=admin.username,
            actor_role=admin.role,
            action="DELETE_ADMIN",
            target_id=target.username,
            details=f"Removed Admin @{target.username} ({target.scope})",
        )
        target.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    target.is_active = not target.is_active
    target.save(update_fields=["is_active"])
    AuditLog.objects.create(
        actor=admin.username,
        actor_role=admin.role,
        action="TOGGLE_ADMIN",
        target_id=target.username,
        details=f"{'Activated' if target.is_active else 'Deactivated'} Admin @{target.username} ({target.scope})",
    )
    return Response({"id": str(target.id), "active": target.is_active})


# ============================================================================
# PORTAL BRANDING (CENTER LOGO)
# ============================================================================

@api_view(["GET"])
def get_center_logo(request):
    setting = PortalSetting.objects.filter(key="default").first()
    logo_url = setting.center_logo_data if (setting and setting.center_logo_data) else "/assets/logo.png"
    return Response({"centerLogoUrl": logo_url})


@api_view(["POST"])
def update_center_logo(request):
    admin = get_authenticated_admin(request)
    if not admin:
        return Response({"error": "Admin authentication required."}, status=status.HTTP_401_UNAUTHORIZED)

    logo_data = (request.data.get("centerLogoData") or "").strip()
    if logo_data and not logo_data.startswith("data:image/"):
        return Response(
            {"error": "Invalid image format. Please upload a PNG, JPEG, or WebP image."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    setting, _ = PortalSetting.objects.get_or_create(key="default")
    setting.center_logo_data = logo_data
    setting.updated_by = admin.username
    setting.save()

    AuditLog.objects.create(
        actor=admin.username,
        actor_role=admin.role,
        action="UPDATE_LOGO",
        target_id="center_logo",
        details="Reset center logo to default 10T emblem" if not logo_data else "Updated portal center logo",
    )

    return Response(
        {
            "centerLogoUrl": setting.center_logo_data or "/assets/logo.png",
            "updatedBy": admin.username,
        }
    )
