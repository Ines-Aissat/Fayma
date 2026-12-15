
def calculate_balance(forecast, initial_balance):
    """
    Calcule le solde prévisionnel cumulé
    à partir du solde actuel.
    """

    result = forecast.copy()

    result["predicted_balance"] = (
        initial_balance + result["predicted_net"].cumsum()
    )

    return result


def detect_alerts(initial_balance, min_threshold, forecast):
    """
    Détecte les risques de passage sous le seuil minimum.
    """

    projected_balances = forecast["predicted_balance"]

    alerts = []

    if initial_balance < min_threshold:
        alert_type = "immediate"

        alerts.append({
            "type": "immediate",
            "message": "Le solde actuel est déjà inférieur au seuil minimum.",
            "date": None
        })

    else:
        risk_days = forecast[
            forecast["predicted_balance"] < min_threshold
        ]

        if not risk_days.empty:
            alert_type = "predictive"

            first_risk = risk_days.iloc[0]

            alerts.append({
                "type": "predictive",
                "message": (
                    "Un passage sous le seuil minimum est prévu."
                ),
                "date": first_risk["date"].strftime("%Y-%m-%d")
            })

        else:
            alert_type = "none"

    return {
        "alert_type": alert_type,
        "alerts": alerts,
        "minimum_balance": float(projected_balances.min()),
        "final_balance": float(projected_balances.iloc[-1])
    }
