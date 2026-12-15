
from fastapi import APIRouter, HTTPException

from app.schemas.forecast import (
    ForecastRequest,
    ForecastResponse,
    DailyForecast
)

from app.services.prediction import predict_net_flow
from app.services.events import apply_planned_events
from app.services.alerts import calculate_balance, detect_alerts


router = APIRouter()


@router.post("/forecast", response_model=ForecastResponse)
def create_forecast(request: ForecastRequest):

    try:
        # 1. Prévisions des revenus et dépenses
        forecast = predict_net_flow(
            request.transactions,
            request.horizon_days,
            request.planned_events
        )

        # 2. Intégration des événements futurs
        forecast = apply_planned_events(
            forecast,
            request.planned_events
        )

        # 3. Calcul du solde prévisionnel
        forecast = calculate_balance(
            forecast,
            request.initial_balance
        )

        # 4. Détection des alertes
        alert_result = detect_alerts(
            request.initial_balance,
            request.min_threshold,
            forecast
        )

        # 5. Préparation des prévisions quotidiennes
        daily_forecasts = [
            DailyForecast(
                date=row.date.date(),
                predicted_income=float(row.predicted_income),
                predicted_expense=float(row.predicted_expense),
                predicted_net=float(row.predicted_net),
                planned_events_net=float(row.planned_events_net),
                predicted_balance=float(row.predicted_balance)
            )
            for row in forecast.itertuples()
        ]

        # 6. Réponse API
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

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))

    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))
