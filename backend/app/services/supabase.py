import os
import asyncio
from pathlib import Path

import httpx
from dotenv import load_dotenv
from fastapi import HTTPException

load_dotenv(Path(__file__).resolve().parents[2] / ".env")

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_PUBLISHABLE_KEY")


async def get_user_financial_data(user_id: str, access_token: str):
    if not SUPABASE_URL or not SUPABASE_KEY:
        raise HTTPException(
            status_code=500,
            detail="Configuration Supabase manquante."
        )

    headers = {
        "apikey": SUPABASE_KEY,
        "Authorization": f"Bearer {access_token}",
    }

    queries = [
        ("business_settings", {
            "user_id": f"eq.{user_id}",
            "select": "initial_balance,min_threshold,horizon_days",
        }),
        ("transactions", {
            "user_id": f"eq.{user_id}",
            "select": "date,type,amount,category,label,notes",
            "order": "date.asc",
        }),
        ("planned_events", {
            "user_id": f"eq.{user_id}",
            "select": "date,type,amount,category,label,notes,recurrence,end_date,delay_days",
            "order": "date.asc",
        }),
    ]

    async with httpx.AsyncClient(timeout=15) as client:
        try:
            responses = await asyncio.gather(*[
                client.get(
                    f"{SUPABASE_URL}/rest/v1/{table}",
                    headers=headers,
                    params=params,
                )
                for table, params in queries
            ])

            for response in responses:
                response.raise_for_status()

        except httpx.HTTPError as e:
            print("ERREUR SUPABASE :", repr(e))
            if hasattr(e, "response") and e.response is not None:
                print("DÉTAIL :", e.response.text)
            raise HTTPException(
                502,
                detail="Erreur lors de la récupération des données Supabase."
            )

    return {
        "settings": responses[0].json(),
        "transactions": responses[1].json(),
        "planned_events": responses[2].json(),
    }