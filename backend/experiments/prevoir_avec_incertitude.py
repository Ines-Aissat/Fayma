
"""Fayma - Prévisions avec intervalles d'incertitude P10-P90."""

import os
import warnings
import numpy as np
import pandas as pd
from statsmodels.tsa.holtwinters import ExponentialSmoothing

warnings.filterwarnings("ignore")
os.chdir(os.path.dirname(os.path.abspath(__file__)))

# Configuration
INITIAL_BALANCE = 90_000
MIN_THRESHOLD = 50_000
HORIZON = 30
N_SIMULATIONS = 2000
BLOCK_SIZE = 7
RANDOM_SEED = 42

rng = np.random.default_rng(RANDOM_SEED)

# --------------------------------------------------
# 1. HISTORIQUE
# --------------------------------------------------

history = pd.read_csv(
    "historique_quotidien.csv",
    parse_dates=["date"]
).sort_values("date").reset_index(drop=True)

history["net"] = (
    history["total_income"] - history["total_expense"]
)

net_history = history["net"].astype(float).to_numpy()

if len(net_history) < 30:
    raise ValueError("Historique insuffisant.")

# --------------------------------------------------
# 2. MODÈLE HOLT-WINTERS
# --------------------------------------------------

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

residuals = np.asarray(fitted.resid, dtype=float)
residuals = residuals[np.isfinite(residuals)]

# Centrage des résidus
residuals = residuals - residuals.mean()

if len(residuals) < BLOCK_SIZE:
    raise ValueError("Pas assez de résidus pour le bootstrap.")

last_date = history["date"].max()

future_dates = pd.date_range(
    start=last_date + pd.Timedelta(days=1),
    periods=HORIZON,
    freq="D"
)

# --------------------------------------------------
# 3. ÉVÉNEMENTS FUTURS
# --------------------------------------------------

def load_events(filename):

    events = pd.read_csv(
        filename,
        parse_dates=["date"]
    )

    required = {"date", "type", "amount", "label"}

    if not required.issubset(events.columns):
        raise ValueError(
            f"Colonnes manquantes : {required - set(events.columns)}"
        )

    if not events["type"].isin(["income", "expense"]).all():
        raise ValueError("Type d'événement invalide.")

    events["amount"] = pd.to_numeric(
        events["amount"],
        errors="raise"
    )

    if (events["amount"] < 0).any():
        raise ValueError("Les montants doivent être positifs.")

    events["signed_amount"] = np.where(
        events["type"] == "income",
        events["amount"],
        -events["amount"]
    )

    # Contrôle des dates
    events = events[
        events["date"].isin(future_dates)
    ].copy()

    daily = (
        events.groupby("date")["signed_amount"]
        .sum()
        .reindex(future_dates, fill_value=0)
    )

    return daily.to_numpy(dtype=float)


# --------------------------------------------------
# 4. BOOTSTRAP DES ERREURS
# --------------------------------------------------

def generate_residual_path():

    sampled = []

    max_start = len(residuals) - BLOCK_SIZE

    while len(sampled) < HORIZON:

        start = rng.integers(0, max_start + 1)

        block = residuals[
            start:start + BLOCK_SIZE
        ]

        sampled.extend(block.tolist())

    return np.asarray(sampled[:HORIZON])


# --------------------------------------------------
# 5. SIMULATIONS
# --------------------------------------------------

def simulate_scenario(filename, scenario_name):

    events = load_events(filename)

    # Chaque ligne représente une trajectoire possible
    simulated_net = np.zeros(
        (N_SIMULATIONS, HORIZON)
    )

    for i in range(N_SIMULATIONS):

        errors = generate_residual_path()

        simulated_net[i] = (
            forecast + errors + events
        )

    # Soldes cumulés
    balances = (
        INITIAL_BALANCE
        + np.cumsum(simulated_net, axis=1)
    )

    # Quantiles quotidiens
    p10 = np.percentile(balances, 10, axis=0)
    p50 = np.percentile(balances, 50, axis=0)
    p90 = np.percentile(balances, 90, axis=0)

    # Probabilité de passer sous le seuil chaque jour
    daily_alert_probability = np.mean(
        balances < MIN_THRESHOLD,
        axis=0
    )

    # Probabilité de passer sous le seuil au moins une fois
    global_alert_probability = np.mean(
        np.any(balances < MIN_THRESHOLD, axis=1)
    )

    result = pd.DataFrame({
        "date": future_dates,
        "flux_habituel_prevu": forecast,
        "evenements": events,
        "p10": p10,
        "p50": p50,
        "p90": p90,
        "probabilite_sous_seuil": daily_alert_probability
    })

    result["scenario"] = scenario_name

    filename_out = (
        "incertitude_normal.csv"
        if scenario_name == "Normal"
        else "incertitude_retard.csv"
    )

    result.to_csv(filename_out, index=False)

    print(f"\n--- {scenario_name} ---")
    print(
        result[
            [
                "date", "p10", "p50", "p90",
                "probabilite_sous_seuil"
            ]
        ].to_string(
            index=False,
            formatters={
                "p10": "{:,.0f}".format,
                "p50": "{:,.0f}".format,
                "p90": "{:,.0f}".format,
                "probabilite_sous_seuil": "{:.1%}".format
            }
        )
    )

    print(
        "\nProbabilité de passer sous le seuil "
        "au moins une fois : "
        f"{global_alert_probability:.1%}"
    )

    print(
        "Solde médian final : "
        f"{p50[-1]:,.0f} DA"
    )

    print(
        "Intervalle final P10-P90 : "
        f"[{p10[-1]:,.0f} ; {p90[-1]:,.0f}] DA"
    )

    return result


# --------------------------------------------------
# 6. COMPARAISON
# --------------------------------------------------

normal = simulate_scenario(
    "evenements_futurs.csv",
    "Normal"
)

delayed = simulate_scenario(
    "evenements_futurs_retard.csv",
    "Retard"
)

comparison = pd.DataFrame({
    "date": future_dates,
    "p10_normal": normal["p10"],
    "p50_normal": normal["p50"],
    "p90_normal": normal["p90"],
    "p10_retard": delayed["p10"],
    "p50_retard": delayed["p50"],
    "p90_retard": delayed["p90"]
})

comparison.to_csv(
    "comparaison_incertitude.csv",
    index=False
)

print("\nFichiers générés :")
print("- incertitude_normal.csv")
print("- incertitude_retard.csv")
print("- comparaison_incertitude.csv")

print("\nSimulation terminée.")
