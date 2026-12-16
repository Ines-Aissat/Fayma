
from fastapi import APIRouter, HTTPException, Depends, Body

from app.schemas.forecast import (
    ForecastRequest,
    ForecastResponse,
    DailyForecast
)

from app.services.prediction import predict_net_flow
from app.services.events import apply_planned_events
from app.services.alerts import calculate_balance, detect_alerts
from app.services.uncertainty import apply_balance_intervals
from app.services.supabase import get_user_financial_data
from app.auth import get_current_user

router = APIRouter()


@router.post("/forecast", response_model=ForecastResponse)
async def create_forecast(
    payload: ForecastRequest | None = Body(default=None),
    current_user: dict = Depends(get_current_user)
):
    # Body present (sent by the frontend) -> use it. Empty body -> read the merchant's data from Supabase.
    try:
        if payload is not None:
            request = payload
        else:
            user_id = current_user["user"]["id"]
            access_token = current_user["access_token"]
            data = await get_user_financial_data(user_id, access_token)

            if not data["settings"]:
                raise HTTPException(
                    status_code=404,
                    detail="Parametres du commerce introuvables."
                )

            settings = data["settings"][0]
            request = ForecastRequest(
                initial_balance=settings["initial_balance"],
                min_threshold=settings["min_threshold"],
                horizon_days=settings["horizon_days"],
                transactions=data["transactions"],
                planned_events=data["planned_events"]
            )

        # 3. Predictions
        forecast = predict_net_flow(
            request.transactions,
            request.horizon_days,
            request.planned_events
        )

        # 4. Evenements futurs
        forecast = apply_planned_events(
            forecast,
            request.planned_events
        )

        # 5. Calcul du solde
        forecast = calculate_balance(
            forecast,
            request.initial_balance
        )

        # 6. Intervalles d'incertitude
        forecast = apply_balance_intervals(
            forecast,
            request.horizon_days
        )

        # 7. Alertes
        alert_result = detect_alerts(
            request.initial_balance,
            request.min_threshold,
            forecast
        )

        # 8. Previsions quotidiennes
        daily_forecasts = [
            DailyForecast(
                date=row.date.date(),
                predicted_income=float(row.predicted_income),
                predicted_expense=float(row.predicted_expense),
                predicted_net=float(row.predicted_net),
                planned_events_net=float(row.planned_events_net),
                predicted_balance=float(row.predicted_balance),
                balance_p10=float(row.balance_p10),
                balance_p90=float(row.balance_p90)
            )
            for row in forecast.itertuples()
        ]

        # 9. Reponse API
        return ForecastResponse(
            horizon_days=request.horizon_days,
            model_used="Holt-Winters additif hebdomadaire",
            initial_balance=request.initial_balance,
            min_threshold=request.min_threshold,
            final_balance=alert_result["final_balance"],
            minimum_balance=alert_result["minimum_balance"],
            alert_type=alert_result["alert_type"],
            alerts=alert_result["alerts"],
            daily_forecasts=daily_forecasts
        )

    except HTTPException:
        raise

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Erreur lors du calcul des previsions."
        )
