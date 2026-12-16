import httpx
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.auth import SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY

router = APIRouter()


class LoginBody(BaseModel):
    email: str
    password: str = Field(min_length=1)


class RegisterBody(LoginBody):
    name: str = Field(min_length=1)


def _headers():
    if not SUPABASE_URL or not SUPABASE_PUBLISHABLE_KEY:
        raise HTTPException(500, "Configuration Supabase manquante.")
    return {"apikey": SUPABASE_PUBLISHABLE_KEY}


async def _post(path: str, json: dict):
    try:
        async with httpx.AsyncClient(timeout=15) as c:
            return await c.post(f"{SUPABASE_URL}{path}", headers=_headers(), json=json)
    except httpx.RequestError:
        raise HTTPException(503, "Impossible de contacter Supabase.")


async def _save_profile(data: dict, shop_name: str):
    """Best effort: store the shop name in public.profiles (ignored if it already exists or RLS refuses)."""
    uid, token = (data.get("user") or {}).get("id"), data.get("access_token")
    if not uid or not token:
        return
    try:
        async with httpx.AsyncClient(timeout=15) as c:
            await c.post(
                f"{SUPABASE_URL}/rest/v1/profiles?on_conflict=id",
                headers={**_headers(), "Authorization": f"Bearer {token}",
                         "Prefer": "resolution=ignore-duplicates,return=minimal"},
                json={"id": uid, "shop_name": shop_name},
            )
    except httpx.RequestError:
        pass


async def _profile_name(data: dict) -> str:
    uid, token = (data.get("user") or {}).get("id"), data.get("access_token")
    try:
        async with httpx.AsyncClient(timeout=15) as c:
            r = await c.get(f"{SUPABASE_URL}/rest/v1/profiles",
                            headers={**_headers(), "Authorization": f"Bearer {token}"},
                            params={"id": f"eq.{uid}", "select": "shop_name"})
        rows = r.json() if r.status_code == 200 else []
        return rows[0]["shop_name"] if rows else ""
    except (httpx.RequestError, ValueError, KeyError):
        return ""


def _session(data: dict, fallback_name: str = ""):
    user = data.get("user") or {}
    meta = user.get("user_metadata") or {}
    return {
        "name": meta.get("name") or fallback_name or (user.get("email") or "").split("@")[0],
        "email": user.get("email"),
        "access_token": data.get("access_token"),
    }


@router.post("/auth/login")
async def login(body: LoginBody):
    r = await _post("/auth/v1/token?grant_type=password",
                    {"email": body.email.strip().lower(), "password": body.password})
    if r.status_code != 200:
        raise HTTPException(401, "invalid_credentials")
    data = r.json()
    name = ""
    if not ((data.get("user") or {}).get("user_metadata") or {}).get("name"):
        name = await _profile_name(data)
    return _session(data, name)


@router.post("/auth/register")
async def register(body: RegisterBody):
    email = body.email.strip().lower()
    r = await _post("/auth/v1/signup", {
        "email": email, "password": body.password,
        "data": {"name": body.name.strip()},
    })
    if r.status_code >= 400:
        msg = (r.text or "").lower()
        if "already" in msg or "registered" in msg:
            raise HTTPException(409, "email_exists")
        raise HTTPException(400, "register_failed")
    data = r.json()
    if not data.get("access_token"):
        # Email confirmation enabled on Supabase, or user already exists (obfuscated response).
        login_r = await _post("/auth/v1/token?grant_type=password", {"email": email, "password": body.password})
        if login_r.status_code != 200:
            raise HTTPException(409, "email_exists_or_unconfirmed")
        data = login_r.json()
    await _save_profile(data, body.name.strip())
    return _session(data, body.name.strip())
