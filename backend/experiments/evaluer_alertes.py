
"""Fayma - Evaluation spécifique du système d'alertes."""

import os
import warnings
import numpy as np
import pandas as pd
from statsmodels.tsa.holtwinters import ExponentialSmoothing

warnings.filterwarnings("ignore")

# Configuration
TRAIN_DAYS = 365
HORIZONS = [7, 30]
MIN_THRESHOLD = 50_000
SCENARIOS = [150_000, 80_000, 55_000, 40_000]

os.chdir(os.path.dirname(os.path.abspath(__file__)))

# Chargement des données
df = pd.read_csv("historique_quotidien.csv", parse_dates=["date"])
df = df.sort_values("date").reset_index(drop=True)

required = {"date", "total_income", "total_expense"}
if not required.issubset(df.columns):
    raise ValueError(f"Colonnes manquantes : {required - set(df.columns)}")

df["net"] = df["total_income"] - df["total_expense"]

if len(df) <= TRAIN_DAYS + max(HORIZONS):
    raise ValueError("Historique insuffisant pour cette évaluation.")


def forecast_hw(history, horizon):
    """Prévision du flux net avec Holt-Winters."""
    try:
        model = ExponentialSmoothing(
            history,
            trend="add",
            seasonal="add",
            seasonal_periods=7,
            initialization_method="estimated"
        )
        fitted = model.fit(optimized=True)
        return np.asarray(fitted.forecast(horizon), dtype=float)
    except Exception:
        # Repli : moyenne des mêmes jours de la semaine
        last_week = np.asarray(history[-7:], dtype=float)
        return np.resize(last_week, horizon)


def forecast_baseline(history, horizon):
    """Répète les flux de la dernière semaine."""
    return np.resize(np.asarray(history[-7:], dtype=float), horizon)


def alert_type(opening_balance, threshold, net_forecast):
    """Détermine le type d'alerte prévisionnelle."""
    if opening_balance < threshold:
        return "immediate"

    projected_balances = opening_balance + np.cumsum(net_forecast)

    if np.min(projected_balances) < threshold:
        return "predictive"

    return "none"


def confusion_metrics(y_true, y_pred):
    tp = int(np.sum((y_true == 1) & (y_pred == 1)))
    fp = int(np.sum((y_true == 0) & (y_pred == 1)))
    fn = int(np.sum((y_true == 1) & (y_pred == 0)))
    tn = int(np.sum((y_true == 0) & (y_pred == 0)))

    precision = tp / (tp + fp) if tp + fp else 0
    recall = tp / (tp + fn) if tp + fn else 0
    f1 = (
        2 * precision * recall / (precision + recall)
        if precision + recall else 0
    )

    return {
        "precision": precision,
        "recall": recall,
        "f1": f1,
        "tp": tp,
        "fp": fp,
        "fn": fn,
        "tn": tn
    }


# --------------------------------------------------
# 1. Tests contrôlés de la logique des alertes
# --------------------------------------------------

tests = [
    {
        "nom": "Solde confortable sans passage sous le seuil",
        "balance": 150_000,
        "flux": [-2_000, -3_000, -1_000],
        "attendu": "none"
    },
    {
        "nom": "Solde proche du seuil avec passage en dessous",
        "balance": 55_000,
        "flux": [-2_000, -4_000, -6_000],
        "attendu": "predictive"
    },
    {
        "nom": "Solde déjà sous le seuil",
        "balance": 40_000,
        "flux": [5_000, 2_000, 3_000],
        "attendu": "immediate"
    },
    {
        "nom": "Solde au seuil sans baisse",
        "balance": 50_000,
        "flux": [1_000, 2_000, 3_000],
        "attendu": "none"
    }
]

test_results = []

for test in tests:
    result = alert_type(
        test["balance"],
        MIN_THRESHOLD,
        test["flux"]
    )

    test_results.append({
        "test": test["nom"],
        "attendu": test["attendu"],
        "obtenu": result,
        "valide": result == test["attendu"]
    })

tests_df = pd.DataFrame(test_results)
tests_df.to_csv("tests_controles_alertes.csv", index=False)

print("\nTESTS CONTRÔLÉS")
print(tests_df.to_string(index=False))

if not tests_df["valide"].all():
    raise AssertionError("Au moins un test contrôlé a échoué.")


# --------------------------------------------------
# 2. Backtest des alertes sur l'historique
# --------------------------------------------------

results = []

net = df["net"].to_numpy(dtype=float)

for horizon in HORIZONS:
    for origin in range(TRAIN_DAYS, len(df) - horizon + 1):

        history = net[:origin]
        actual_future = net[origin:origin + horizon]

        predictions = {
            "Holt-Winters": forecast_hw(history, horizon),
            "Baseline": forecast_baseline(history, horizon)
        }

        for opening_balance in SCENARIOS:

            actual_balances = (
                opening_balance + np.cumsum(actual_future)
            )

            # Une situation déjà critique n'est pas un cas
            # de détection prévisionnelle.
            immediate = opening_balance < MIN_THRESHOLD

            actual_alert = (
                not immediate
                and np.min(actual_balances) < MIN_THRESHOLD
            )

            for model_name, predicted_net in predictions.items():

                predicted_balances = (
                    opening_balance + np.cumsum(predicted_net)
                )

                predicted_alert = (
                    not immediate
                    and np.min(predicted_balances) < MIN_THRESHOLD
                )

                results.append({
                    "date_origine": df.loc[origin, "date"],
                    "horizon": horizon,
                    "modele": model_name,
                    "solde_depart": opening_balance,
                    "alerte_immediate": immediate,
                    "minimum_solde_reel": np.min(actual_balances),
                    "minimum_solde_prevu": np.min(predicted_balances),
                    "alerte_reelle": actual_alert,
                    "alerte_prevue": predicted_alert
                })


results_df = pd.DataFrame(results)
results_df.to_csv("resultats_alertes_detail.csv", index=False)

# --------------------------------------------------
# 3. Mesures de détection prévisionnelle
# --------------------------------------------------

summary = []

for (horizon, model_name, balance), group in results_df.groupby(
    ["horizon", "modele", "solde_depart"]
):

    # On exclut les alertes immédiates de la mesure
    # de performance prévisionnelle.
    predictive_cases = group[~group["alerte_immediate"]]

    y_true = predictive_cases["alerte_reelle"].astype(int).to_numpy()
    y_pred = predictive_cases["alerte_prevue"].astype(int).to_numpy()

    metrics = confusion_metrics(y_true, y_pred)

    summary.append({
        "horizon": horizon,
        "modele": model_name,
        "solde_depart": balance,
        "cas_evalues": len(predictive_cases),
        "alertes_immediates": int(group["alerte_immediate"].sum()),
        "cas_reellement_critiques": int(y_true.sum()),
        **metrics
    })

summary_df = pd.DataFrame(summary)
summary_df.to_csv("synthese_alertes.csv", index=False)

print("\nSYNTHÈSE DES ALERTES")
print(summary_df.round(3).to_string(index=False))

print("\nFichiers générés :")
print("- tests_controles_alertes.csv")
print("- resultats_alertes_detail.csv")
print("- synthese_alertes.csv")
print("\nÉvaluation terminée.")
