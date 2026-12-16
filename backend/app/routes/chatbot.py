
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.auth import get_current_user
from app.schemas.forecast import ForecastRequest, Transaction
from app.services.supabase import get_user_financial_data
from app.services.recommendations import analyze_sales
from app.services.gemini import generate_chatbot_response

from app.services.prediction import predict_net_flow
from app.services.events import apply_planned_events
from app.services.alerts import calculate_balance, detect_alerts
from app.services.uncertainty import apply_balance_intervals

router = APIRouter()


class ChatbotRequest(BaseModel):
    question: str = Field(min_length=1, max_length=1000)
    # Optional: the frontend's current data (same shape as POST /api/forecast). Falls back to Supabase if absent.
    context: ForecastRequest | None = None


@router.post("/chatbot")
async def chat_with_fayma(
    request: ChatbotRequest,
    current_user: dict = Depends(get_current_user)
):
    try:
        if request.context is not None:
            forecast_request = request.context
        else:
            user_id = current_user["user"]["id"]
            access_token = current_user["access_token"]
            data = await get_user_financial_data(user_id, access_token)

            if not data["settings"]:
                raise HTTPException(
                    status_code=404,
                    detail="Paramètres du commerce introuvables."
                )

            settings = data["settings"][0]
            forecast_request = ForecastRequest(
                initial_balance=settings["initial_balance"],
                min_threshold=settings["min_threshold"],
                horizon_days=settings["horizon_days"],
                transactions=data["transactions"],
                planned_events=data["planned_events"]
            )

        # 3. Analyse commerciale
        transactions = forecast_request.transactions
        sales_analysis = analyze_sales(transactions)

        # 4. Calcul des prévisions financières
        forecast = predict_net_flow(
            forecast_request.transactions,
            forecast_request.horizon_days,
            forecast_request.planned_events
        )

        forecast = apply_planned_events(
            forecast,
            forecast_request.planned_events
        )

        forecast = calculate_balance(
            forecast,
            forecast_request.initial_balance
        )

        forecast = apply_balance_intervals(
            forecast,
            forecast_request.horizon_days
        )

        # 5. Détection des alertes
        alert_result = detect_alerts(
            forecast_request.initial_balance,
            forecast_request.min_threshold,
            forecast
        )

        # 6. Préparation des données financières
        daily_forecasts = [
            {
                "date": row.date.date().isoformat(),
                "predicted_income": round(float(row.predicted_income), 2),
                "predicted_expense": round(float(row.predicted_expense), 2),
                "predicted_net": round(float(row.predicted_net), 2),
                "planned_events_net": round(float(row.planned_events_net), 2),
                "predicted_balance": round(float(row.predicted_balance), 2),
                "balance_p10": round(float(row.balance_p10), 2),
                "balance_p90": round(float(row.balance_p90), 2)
            }
            for row in forecast.itertuples()
        ]

        financial_analysis = {
            "initial_balance": forecast_request.initial_balance,
            "minimum_threshold": forecast_request.min_threshold,
            "horizon_days": forecast_request.horizon_days,
            "final_balance": alert_result["final_balance"],
            "minimum_balance": alert_result["minimum_balance"],
            "alert_type": alert_result["alert_type"],
            "alerts": alert_result["alerts"],
            "daily_forecasts": daily_forecasts
        }

        # 7. Analyse complète destinée à Fayma
        analysis = {
            "commercial_analysis": sales_analysis,
            "financial_analysis": financial_analysis
        }

        # 8. Génération de la réponse
        answer = await generate_chatbot_response(
            request.question,
            analysis
        )

        return {
            "assistant": "Fayma",
            "answer": answer,
            "analysis": analysis
        }

    except HTTPException:
        raise

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:
        print("ERREUR CHATBOT :", repr(error))
        raise HTTPException(
            status_code=500,
            detail="Erreur lors du traitement de la demande."
        )
