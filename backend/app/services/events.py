
import pandas as pd
from dateutil.relativedelta import relativedelta


def generate_occurrences(event, horizon_start, horizon_end):
    """Génère les dates d'occurrence d'un événement dans l'horizon."""

    start_date = pd.Timestamp(event.date).normalize()
    end_date = (
        pd.Timestamp(event.end_date).normalize()
        if event.end_date is not None
        else horizon_end
    )

    limit_date = min(end_date, horizon_end)
    recurrence = event.recurrence

    if recurrence == "none":
        dates = [start_date] if horizon_start <= start_date <= limit_date else []

    else:
        dates = []
        index = 0

        while True:
            if recurrence == "weekly":
                occurrence = start_date + pd.Timedelta(weeks=index)

            elif recurrence == "monthly":
                occurrence = start_date + relativedelta(months=index)

            elif recurrence == "quarterly":
                occurrence = start_date + relativedelta(months=3 * index)

            elif recurrence == "yearly":
                occurrence = start_date + relativedelta(years=index)

            else:
                raise ValueError(
                    f"Fréquence de récurrence inconnue : {recurrence}"
                )

            if occurrence > limit_date:
                break

            if occurrence >= horizon_start:
                dates.append(occurrence)

            index += 1

    # Application du retard éventuel
    return [
        date + pd.Timedelta(days=event.delay_days)
        for date in dates
        if horizon_start
        <= date + pd.Timedelta(days=event.delay_days)
        <= horizon_end
    ]


def apply_planned_events(forecast, planned_events):
    result = forecast.copy()

    result["date"] = pd.to_datetime(result["date"]).dt.normalize()

    horizon_start = result["date"].min()
    horizon_end = result["date"].max()

    events = []

    for event in planned_events:
        occurrence_dates = generate_occurrences(
            event,
            horizon_start,
            horizon_end
        )

        for occurrence_date in occurrence_dates:
            events.append({
                "date": occurrence_date,
                "type": event.type,
                "amount": float(event.amount)
            })

    if not events:
        result["planned_events_net"] = 0.0
        return result

    events_df = pd.DataFrame(events)

    daily_events = events_df.pivot_table(
        index="date",
        columns="type",
        values="amount",
        aggfunc="sum",
        fill_value=0
    )

    for column in ["income", "expense"]:
        if column not in daily_events.columns:
            daily_events[column] = 0.0

    daily_events = daily_events.rename(columns={
        "income": "planned_income",
        "expense": "planned_expense"
    })

    daily_events["planned_events_net"] = (
        daily_events["planned_income"]
        - daily_events["planned_expense"]
    )

    result = result.merge(
        daily_events[
            ["planned_income", "planned_expense", "planned_events_net"]
        ],
        left_on="date",
        right_index=True,
        how="left"
    )

    columns = [
        "planned_income",
        "planned_expense",
        "planned_events_net"
    ]

    result[columns] = result[columns].fillna(0.0)

    result["predicted_income"] += result["planned_income"]
    result["predicted_expense"] += result["planned_expense"]

    result["predicted_net"] = (
        result["predicted_income"] - result["predicted_expense"]
    )

    return result.drop(columns=["planned_income", "planned_expense"])
