
import numpy as np
import pandas as pd

from statsmodels.tsa.holtwinters import ExponentialSmoothing


def prepare_history(transactions, planned_events=None):
    """
    Prépare l'historique quotidien.

    Les catégories/type correspondant aux événements récurrents
    sont exclues de la prévision statistique.
    """

    all_data = pd.DataFrame([
        {
            "date": transaction.date,
            "type": transaction.type,
            "amount": transaction.amount,
            "category": transaction.category
        }
        for transaction in transactions
    ])

    all_data["date"] = pd.to_datetime(all_data["date"])

    # On conserve toute la période historique, même après filtrage.
    start_date = all_data["date"].min()
    end_date = all_data["date"].max()

    excluded_pairs = set()

    if planned_events:
        excluded_pairs = {
            (event.category, event.type)
            for event in planned_events
            if event.recurrence != "none"
        }

    # Exclusion des catégories récurrentes concernées.
    filtered_data = all_data[
        ~all_data.apply(
            lambda row: (row["category"], row["type"]) in excluded_pairs,
            axis=1
        )
    ]

    dates = pd.date_range(
        start=start_date,
        end=end_date,
        freq="D"
    )

    if filtered_data.empty:
        daily = pd.DataFrame(index=dates)
    else:
        daily = filtered_data.pivot_table(
            index="date",
            columns="type",
            values="amount",
            aggfunc="sum",
            fill_value=0
        )

        daily = daily.reindex(dates, fill_value=0)

    for column in ["income", "expense"]:
        if column not in daily.columns:
            daily[column] = 0.0

    return daily[["income", "expense"]].astype(float)


def forecast_series(series, horizon_days):
    if len(series) < 28:
        raise ValueError(
            "Au moins 28 jours d'historique sont nécessaires."
        )

    if series.nunique() == 1:
        return np.full(horizon_days, float(series.iloc[0]))

    model = ExponentialSmoothing(
        series,
        trend=None,
        seasonal="add",
        seasonal_periods=7,
        initialization_method="estimated"
    )

    fitted_model = model.fit(optimized=True)
    predictions = fitted_model.forecast(horizon_days)

    return np.maximum(predictions.values, 0)


def predict_net_flow(transactions, horizon_days, planned_events=None):

    history = prepare_history(
        transactions,
        planned_events
    )

    predicted_income = forecast_series(
        history["income"],
        horizon_days
    )

    predicted_expense = forecast_series(
        history["expense"],
        horizon_days
    )

    future_dates = pd.date_range(
        start=history.index[-1] + pd.Timedelta(days=1),
        periods=horizon_days,
        freq="D"
    )

    result = pd.DataFrame({
        "date": future_dates,
        "predicted_income": predicted_income,
        "predicted_expense": predicted_expense
    })

    result["predicted_net"] = (
        result["predicted_income"]
        - result["predicted_expense"]
    )

    return result
