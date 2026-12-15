
"""Fayma - Prévision du solde avec événements futurs."""

import os
import warnings
import numpy as np
import pandas as pd
from statsmodels.tsa.holtwinters import ExponentialSmoothing

warnings.filterwarnings("ignore")

os.chdir(os.path.dirname(os.path.abspath(__file__)))

# -----------------------------
# PARAMÈTRES
# -----------------------------

INITIAL_BALANCE = 90_000  # À remplacer par le solde réel du commerçant
MIN_THRESHOLD = 50_000
HORIZON = 30

# -----------------------------
# 1. CHARGEMENT DE L'HISTORIQUE
# -----------------------------

history = pd.read_csv(
    "historique_quotidien.csv",
    parse_dates=["date"]
)

history = history.sort_values("date").reset_index(drop=True)

history["net"] = (
    history["total_income"] - history["total_expense"]
)

if len(history) < 14:
    raise ValueError("Historique insuffisant.")

net_history = history["net"].astype(float)

# -----------------------------
# 2. PRÉVISION HOLT-WINTERS
# -----------------------------

model = ExponentialSmoothing(
    net_history,
    trend="add",
    seasonal="add",
    seasonal_periods=7,
    initialization_method="estimated"
)

fitted = model.fit(optimized=True)

forecast = np.asarray(
    fitted.forecast(HORIZON),
    dtype=float
)

# Dates futures
last_date = history["date"].max()

future_dates = pd.date_range(
    start=last_date + pd.Timedelta(days=1),
    periods=HORIZON,
    freq="D"
)

prediction = pd.DataFrame({
    "date": future_dates,
    "flux_habituel": forecast
})

# -----------------------------
# 3. CHARGEMENT DES ÉVÉNEMENTS
# -----------------------------

def load_events(filename):

    events = pd.read_csv(filename, parse_dates=["date"])

    required = {"date", "type", "amount", "label"}

    if not required.issubset(events.columns):
        raise ValueError(
            f"Colonnes manquantes dans {filename}"
        )

    if not events["type"].isin(["income", "expense"]).all():
        raise ValueError("Type d'événement inconnu.")

    events["amount"] = pd.to_numeric(
        events["amount"],
        errors="raise"
    )

    if (events["amount"] < 0).any():
        raise ValueError(
            "Les montants doivent être positifs. "
            "Le signe est déterminé par le type."
        )

    # Recettes positives, dépenses négatives
    events["signed_amount"] = np.where(
        events["type"] == "income",
        events["amount"],
        -events["amount"]
    )

    # On conserve uniquement les événements de l'horizon
    events = events[
        events["date"].isin(future_dates)
    ].copy()

    return events


# -----------------------------
# 4. CALCUL D'UN SCÉNARIO
# -----------------------------

def calculate_scenario(filename, scenario_name):

    events = load_events(filename)

    # Agrégation des événements par jour
    daily_events = (
        events.groupby("date")["signed_amount"]
        .sum()
        .reset_index()
        .rename(columns={
            "signed_amount": "evenements"
        })
    )

    result = prediction.merge(
        daily_events,
        on="date",
        how="left"
    )

    result["evenements"] = result["evenements"].fillna(0)

    # Flux total prévu
    result["flux_final"] = (
        result["flux_habituel"] + result["evenements"]
    )

    # Solde quotidien
    result["solde_prevu"] = (
        INITIAL_BALANCE + result["flux_final"].cumsum()
    )

    # Alertes
    result["alerte"] = (
        result["solde_prevu"] < MIN_THRESHOLD
    )

    # Détail des événements
    result["scenario"] = scenario_name

    return result, events


# -----------------------------
# 5. COMPARAISON DES SCÉNARIOS
# -----------------------------

normal, normal_events = calculate_scenario(
    "evenements_futurs.csv",
    "Normal"
)

delayed, delayed_events = calculate_scenario(
    "evenements_futurs_retard.csv",
    "Retard client"
)

# Export des résultats
normal.to_csv(
    "prevision_scenario_normal.csv",
    index=False
)

delayed.to_csv(
    "prevision_scenario_retard.csv",
    index=False
)

# -----------------------------
# 6. RÉSUMÉ
# -----------------------------

def show_summary(result, name):

    print(f"\n--- SCÉNARIO : {name} ---")

    print(
        result[
            [
                "date",
                "flux_habituel",
                "evenements",
                "flux_final",
                "solde_prevu",
                "alerte"
            ]
        ].to_string(
            index=False,
            formatters={
                "flux_habituel": "{:,.0f}".format,
                "evenements": "{:,.0f}".format,
                "flux_final": "{:,.0f}".format,
                "solde_prevu": "{:,.0f}".format
            }
        )
    )

    print(
        "\nSolde final : "
        f"{result['solde_prevu'].iloc[-1]:,.0f} DA"
    )

    print(
        "Solde minimum : "
        f"{result['solde_prevu'].min():,.0f} DA"
    )

    alert_days = result[result["alerte"]]

    if len(alert_days):
        print("ALERTE : seuil dépassé !")
        print(
            "Premier jour sous le seuil : "
            f"{alert_days.iloc[0]['date'].date()}"
        )
    else:
        print("Aucune alerte prévisionnelle.")

    print(
        "Événements intégrés : "
        f"{len(result[result['evenements'] != 0])} jours"
    )


show_summary(normal, "NORMAL")
show_summary(delayed, "RETARD CLIENT")

# -----------------------------
# 7. IMPACT DU RETARD
# -----------------------------

comparison = pd.DataFrame({
    "date": normal["date"],
    "solde_normal": normal["solde_prevu"],
    "solde_retard": delayed["solde_prevu"]
})

comparison["impact_retard"] = (
    comparison["solde_retard"]
    - comparison["solde_normal"]
)

comparison.to_csv(
    "comparaison_scenarios.csv",
    index=False
)

print("\n--- IMPACT DU RETARD ---")

print(
    comparison[
        comparison["impact_retard"] != 0
    ].to_string(index=False)
)

print("\nFichiers générés :")
print("- prevision_scenario_normal.csv")
print("- prevision_scenario_retard.csv")
print("- comparaison_scenarios.csv")

print("\nPrévisions terminées.")
