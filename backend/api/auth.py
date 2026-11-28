from api.models import AdminAccount, Cadet


def get_bearer_token(request) -> str:
    auth = request.headers.get("Authorization", "")
    if auth.startswith("Bearer "):
        return auth[7:].strip()
    return ""


def get_authenticated_cadet(request):
    token = get_bearer_token(request)
    if not token:
        return None
    return Cadet.objects.filter(token=token).first()


def get_authenticated_admin(request):
    token = get_bearer_token(request)
    if not token:
        return None
    return AdminAccount.objects.filter(token=token, is_active=True).first()
