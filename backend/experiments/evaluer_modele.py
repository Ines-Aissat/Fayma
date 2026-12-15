
"""Fayma - Evaluation temporelle des modèles de prévision.

Comparaison :
1. Holt-Winters sur les revenus et dépenses séparément.
2. Holt-Winters directement sur le flux net.
3. Baseline : répétition de la dernière semaine.

Évaluation :
- Erreur sur les revenus, dépenses et flux net.
- Erreur sur le solde cumulé.
- Intervalles P10-P90.
- Détection du passage sous le seuil de trésorerie.

Aucune donnée future n'est utilisée pour entraîner les modèles.
"""

import os
import warnings
import numpy as np
import pandas as pd

from statsmodels.tsa.holtwinters import ExponentialSmoothing

warnings.filterwarnings("ignore")

# ============================================================
# 1. CONFIGURATION
# ============================================================

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
os.chdir(BASE_DIR)

# Solde de référence au premier jour de l'historique.
# Il sert uniquement à simuler une trésorerie historique.
INITIAL_BALANCE = 150000

MIN_THRESHOLD = 50000

TRAIN_DAYS = 365
HORIZONS = [7, 30]

N_SIMULATIONS = 1000
BLOCK_SIZE = 7
RANDOM_SEED = 20261214

rng = np.random.default_rng(RANDOM_SEED)

# ============================================================
# 2. CHARGEMENT ET VALIDATION DES DONNÉES
# ============================================================

Q = pd.read_csv(
    "historique_quotidien.csv",
    parse_dates=["date"]
).set_index("date").sort_index()

T = pd.read_csv(
    "historique_transactions.csv",
    parse_dates=["date"]
)

required_columns = {
    "total_income",
    "total_expense",
    "net_cashflow"
}

if not required_columns.issubset(Q.columns):
    raise ValueError(
        "Colonnes manquantes dans historique_quotidien.csv"
    )

if not Q.index.is_unique:
    raise ValueError("Les dates ne sont pas uniques.")

if len(Q) <= TRAIN_DAYS + max(HORIZONS):
    raise ValueError("Historique insuffisant.")

if Q[list(required_columns)].isna().any().any():
    raise ValueError("Valeurs manquantes dans les données.")

if not Q.index.is_monotonic_increasing:
    raise ValueError("Les dates doivent être triées.")

# Vérification de la continuité quotidienne.
expected_dates = pd.date_range(
    start=Q.index.min(),
    end=Q.index.max(),
    freq="D"
)

if not Q.index.equals(expected_dates):
    raise ValueError(
        "L'historique quotidien contient des dates manquantes."
    )

R = Q["total_income"].astype(float)
E = Q["total_expense"].astype(float)

# On recalcule le flux net pour éviter toute incohérence.
NET = R - E

N = len(Q)
dates = Q.index

print("=" * 65)
print("FAYMA - ÉVALUATION DES MODÈLES")
print("=" * 65)

print(f"Transactions : {len(T):,}")
print(f"Historique : {N} jours")
print(f"Entraînement initial : {TRAIN_DAYS} jours")
print(f"Horizons : {HORIZONS} jours")

# ============================================================
# 3. MODÈLES DE PRÉVISION
# ============================================================

def naive_forecast(y, t, horizon):
    """Répète les sept dernières observations."""

    history = np.asarray(y.iloc[:t], dtype=float)
    last_week = history[-7:]

    if len(last_week) != 7:
        raise ValueError(
            "La baseline nécessite sept observations."
        )

    return np.resize(last_week, horizon)


def fit_hw(y, t, horizon, non_negative=False):
    """
    Ajuste Holt-Winters uniquement sur les données
    disponibles avant la date de prévision.
    """

    history = np.asarray(y.iloc[:t], dtype=float)

    try:
        model = ExponentialSmoothing(
            history,
            trend=None,
            seasonal="add",
            seasonal_periods=7,
            initialization_method="estimated"
        )

        fitted = model.fit(optimized=True)

        prediction = np.asarray(
            fitted.forecast(horizon),
            dtype=float
        )

        fitted_values = np.asarray(
            fitted.fittedvalues,
            dtype=float
        )

        residuals = history - fitted_values

        residuals = residuals[
            np.isfinite(residuals)
        ]

        # Élimination des résidus sensibles à l'initialisation.
        if len(residuals) > 14:
            residuals = residuals[14:]

        if len(residuals) < 10:
            residuals = np.diff(history)

        residuals = residuals[
            np.isfinite(residuals)
        ]

        if len(residuals) < 2:
            residuals = np.array([0.0, 0.0])

        if non_negative:
            prediction = np.maximum(prediction, 0)

        return prediction, residuals, "Holt-Winters"

    except Exception:
        # Repli sur la baseline si le modèle échoue.
        prediction = naive_forecast(y, t, horizon)

        if non_negative:
            prediction = np.maximum(prediction, 0)

        residuals = np.diff(history)
        residuals = residuals[
            np.isfinite(residuals)
        ]

        if len(residuals) < 2:
            residuals = np.array([0.0, 0.0])

        return prediction, residuals, "Baseline (repli)"


# ============================================================
# 4. BOOTSTRAP PAR BLOCS HEBDOMADAIRES
# ============================================================

def bootstrap_errors(residuals, n_simulations, horizon):
    """
    Génère des trajectoires d'erreurs en tirant des blocs
    de résidus de sept jours.

    Cela conserve davantage la structure temporelle que
    le tirage indépendant de chaque résidu.
    """

    residuals = np.asarray(residuals, dtype=float)
    residuals = residuals[np.isfinite(residuals)]

    if len(residuals) < 2:
        residuals = np.array([0.0, 0.0])

    # Centrage des résidus.
    residuals = residuals - np.mean(residuals)

    simulations = np.zeros(
        (n_simulations, horizon)
    )

    if len(residuals) < BLOCK_SIZE:
        simulations = rng.choice(
            residuals,
            size=(n_simulations, horizon),
            replace=True
        )

        return simulations

    for simulation in range(n_simulations):

        sampled = []

        while len(sampled) < horizon:

            start = rng.integers(
                0,
                len(residuals) - BLOCK_SIZE + 1
            )

            block = residuals[
                start:start + BLOCK_SIZE
            ]

            sampled.extend(block)

        simulations[simulation] = sampled[:horizon]

    return simulations


# ============================================================
# 5. MÉTRIQUES
# ============================================================

def calculate_metrics(actual, predicted):

    actual = np.asarray(actual, dtype=float)
    predicted = np.asarray(predicted, dtype=float)

    error = actual - predicted

    mae = np.mean(np.abs(error))
    rmse = np.sqrt(np.mean(error ** 2))

    denominator = np.sum(np.abs(actual))

    wape = (
        100 * np.sum(np.abs(error)) / denominator
        if denominator > 0 else np.nan
    )

    return mae, rmse, wape


def alert_metrics(predicted_below, actual_below):

    predicted_below = np.asarray(
        predicted_below, dtype=bool
    )

    actual_below = np.asarray(
        actual_below, dtype=bool
    )

    tp = np.sum(predicted_below & actual_below)
    fp = np.sum(predicted_below & ~actual_below)
    fn = np.sum(~predicted_below & actual_below)
    tn = np.sum(~predicted_below & ~actual_below)

    precision = (
        tp / (tp + fp)
        if tp + fp else 0.0
    )

    recall = (
        tp / (tp + fn)
        if tp + fn else 0.0
    )

    f1 = (
        2 * precision * recall / (precision + recall)
        if precision + recall else 0.0
    )

    return {
        "precision": precision,
        "recall": recall,
        "f1": f1,
        "tp": int(tp),
        "fp": int(fp),
        "fn": int(fn),
        "tn": int(tn)
    }


# ============================================================
# 6. ÉVALUATION TEMPORELLE
# ============================================================

flow_rows = []
balance_rows = []
alert_rows = []
interval_rows = []

# Origines espacées de sept jours.
# Les 30 derniers jours doivent rester disponibles
# pour évaluer l'horizon maximal.
origins = range(
    TRAIN_DAYS,
    N - max(HORIZONS) + 1,
    7
)

for origin_number, t in enumerate(origins, start=1):

    print(
        f"Évaluation {origin_number} | "
        f"date : {dates[t].date()}",
        end="\r"
    )

    # --------------------------------------------------------
    # 6.1 SOLDE INITIAL À CETTE ORIGINE
    # --------------------------------------------------------

    # Solde simulé après les jours précédant la prévision.
    # Les transactions historiques ne sont donc pas ajoutées
    # une deuxième fois à partir de cette date.
    opening_balance = (
        INITIAL_BALANCE
        + NET.iloc[:t].sum()
    )

    # --------------------------------------------------------
    # 6.2 PRÉVISIONS DES REVENUS ET DÉPENSES
    # --------------------------------------------------------

    pred_R, resid_R, method_R = fit_hw(
        R, t, 30, non_negative=True
    )

    pred_E, resid_E, method_E = fit_hw(
        E, t, 30, non_negative=True
    )

    naive_R = naive_forecast(R, t, 30)
    naive_E = naive_forecast(E, t, 30)

    naive_R = np.maximum(naive_R, 0)
    naive_E = np.maximum(naive_E, 0)

    # --------------------------------------------------------
    # 6.3 PRÉVISION DIRECTE DU FLUX NET
    # --------------------------------------------------------

    pred_NET, resid_NET, method_NET = fit_hw(
        NET, t, 30, non_negative=False
    )

    naive_NET = naive_forecast(NET, t, 30)

    # Prévision du flux net obtenue par les flux séparés.
    separate_NET = pred_R - pred_E

    actual_R = R.iloc[t:t+30].to_numpy()
    actual_E = E.iloc[t:t+30].to_numpy()

    actual_NET = actual_R - actual_E

    # --------------------------------------------------------
    # 6.4 ÉVALUATION PAR HORIZON
    # --------------------------------------------------------

    for horizon in HORIZONS:

        yR = actual_R[:horizon]
        yE = actual_E[:horizon]
        yNET = actual_NET[:horizon]

        fR = pred_R[:horizon]
        fE = pred_E[:horizon]

        nR = naive_R[:horizon]
        nE = naive_E[:horizon]

        fNET_separate = separate_NET[:horizon]
        fNET_direct = pred_NET[:horizon]
        nNET = naive_NET[:horizon]

        # ----------------------------------------------------
        # 6.4.1 ÉVALUATION DES FLUX
        # ----------------------------------------------------

        comparisons = [
            ("Revenus", yR, fR, method_R),
            ("Dépenses", yE, fE, method_E),
            ("Revenus", yR, nR, "Baseline"),
            ("Dépenses", yE, nE, "Baseline"),

            ("Flux net", yNET, fNET_separate, "HW flux séparés"),
            ("Flux net", yNET, fNET_direct, method_NET),
            ("Flux net", yNET, nNET, "Baseline")
        ]

        for flux, actual, prediction, model_name in comparisons:

            mae, rmse, wape = calculate_metrics(
                actual,
                prediction
            )

            flow_rows.append({
                "date_origine": dates[t].date(),
                "horizon": horizon,
                "flux": flux,
                "modele": model_name,
                "MAE": mae,
                "RMSE": rmse,
                "WAPE_pct": wape
            })

        # ----------------------------------------------------
        # 6.4.2 ÉVALUATION DU SOLDE
        # ----------------------------------------------------

        actual_balance = (
            opening_balance
            + np.cumsum(yNET)
        )

        predicted_balances = {
            "HW flux séparés": (
                opening_balance
                + np.cumsum(fNET_separate)
            ),

            "HW flux net": (
                opening_balance
                + np.cumsum(fNET_direct)
            ),

            "Baseline": (
                opening_balance
                + np.cumsum(nNET)
            )
        }

        for model_name, predicted_balance in predicted_balances.items():

            balance_mae = np.mean(
                np.abs(actual_balance - predicted_balance)
            )

            balance_rmse = np.sqrt(
                np.mean(
                    (actual_balance - predicted_balance) ** 2
                )
            )

            final_error = abs(
                actual_balance[-1] - predicted_balance[-1]
            )

            balance_rows.append({
                "date_origine": dates[t].date(),
                "horizon": horizon,
                "modele": model_name,
                "solde_depart": opening_balance,
                "MAE_solde": balance_mae,
                "RMSE_solde": balance_rmse,
                "erreur_solde_final": final_error
            })

        # ----------------------------------------------------
        # 6.4.3 INTERVALLES P10-P90
        # ----------------------------------------------------

        # Les résidus proviennent exclusivement du passé.
        simulated_errors = bootstrap_errors(
            resid_NET,
            N_SIMULATIONS,
            horizon
        )

        simulated_balances = (
            opening_balance
            + np.cumsum(
                fNET_direct[np.newaxis, :]
                + simulated_errors,
                axis=1
            )
        )

        lower = np.quantile(
            simulated_balances, 0.10, axis=0
        )

        upper = np.quantile(
            simulated_balances, 0.90, axis=0
        )

        coverage = np.mean(
            (actual_balance >= lower)
            & (actual_balance <= upper)
        )

        average_width = np.mean(upper - lower)

        interval_rows.append({
            "date_origine": dates[t].date(),
            "horizon": horizon,
            "coverage_pct": 100 * coverage,
            "largeur_moyenne": average_width
        })

        # ----------------------------------------------------
        # 6.4.4 DÉTECTION DES ALERTES
        # ----------------------------------------------------

        actual_below = np.min(actual_balance) < MIN_THRESHOLD

        for model_name, predicted_balance in predicted_balances.items():

            predicted_below = (
                np.min(predicted_balance) < MIN_THRESHOLD
            )

            alert_rows.append({
                "date_origine": dates[t].date(),
                "horizon": horizon,
                "modele": model_name,
                "prediction_alerte": predicted_below,
                "alerte_reelle": actual_below
            })


print("\nÉvaluation terminée.")

# ============================================================
# 7. EXPORT DES RÉSULTATS DÉTAILLÉS
# ============================================================

FLOW = pd.DataFrame(flow_rows)
BALANCE = pd.DataFrame(balance_rows)
INTERVALS = pd.DataFrame(interval_rows)
ALERTS = pd.DataFrame(alert_rows)

FLOW.to_csv("resultats_flux.csv", index=False)
BALANCE.to_csv("resultats_solde.csv", index=False)
INTERVALS.to_csv("resultats_intervalles.csv", index=False)
ALERTS.to_csv("resultats_alertes.csv", index=False)

# ============================================================
# 8. SYNTHÈSES
# ============================================================

flow_summary = (
    FLOW.groupby(["horizon", "flux", "modele"])
    [["MAE", "RMSE", "WAPE_pct"]]
    .mean()
    .reset_index()
)

balance_summary = (
    BALANCE.groupby(["horizon", "modele"])
    [["MAE_solde", "RMSE_solde", "erreur_solde_final"]]
    .mean()
    .reset_index()
)

interval_summary = (
    INTERVALS.groupby("horizon")
    [["coverage_pct", "largeur_moyenne"]]
    .mean()
    .reset_index()
)

alert_summary = []

for horizon in HORIZONS:

    for model_name in ALERTS["modele"].unique():

        subset = ALERTS[
            (ALERTS["horizon"] == horizon)
            & (ALERTS["modele"] == model_name)
        ]

        metrics = alert_metrics(
            subset["prediction_alerte"],
            subset["alerte_reelle"]
        )

        alert_summary.append({
            "horizon": horizon,
            "modele": model_name,
            **metrics
        })

alert_summary = pd.DataFrame(alert_summary)

flow_summary.to_csv("synthese_flux.csv", index=False)
balance_summary.to_csv("synthese_solde.csv", index=False)
interval_summary.to_csv("synthese_intervalles.csv", index=False)
alert_summary.to_csv("synthese_alertes.csv", index=False)

# ============================================================
# 9. GÉNÉRATION DU README
# ============================================================

def markdown_table(frame):

    headers = list(frame.columns)
    rows = frame.astype(str).values.tolist()

    result = [
        "| " + " | ".join(headers) + " |",
        "| " + " | ".join(["---"] * len(headers)) + " |"
    ]

    for row in rows:
        result.append(
            "| " + " | ".join(row) + " |"
        )

    return "\n".join(result)


readme = f"""# Fayma - Évaluation des modèles

## Données

- Transactions : {len(T):,}
- Jours : {N}
- Période : {dates.min().date()} au {dates.max().date()}
- Entraînement initial : {TRAIN_DAYS} jours
- Origines espacées de 7 jours
- Horizons : 7 et 30 jours

Toutes les données sont synthétiques.

## Modèles comparés

1. Holt-Winters sur les revenus et dépenses séparément.
2. Holt-Winters directement sur le flux net.
3. Baseline : répétition de la dernière semaine.

Les modèles sont réajustés à chaque origine temporelle.
Seules les données antérieures à la date de prévision
sont utilisées.

## Simulation du solde

Le solde de référence au premier jour de l'historique
est fixé à {INITIAL_BALANCE} DA.

Pour chaque origine, le solde de départ est calculé en
ajoutant au solde de référence tous les flux nets
historiques antérieurs à cette origine.

Le seuil d'alerte est fixé à {MIN_THRESHOLD} DA.

Cette simulation permet de tester les alertes et les
prévisions de solde. Le solde de référence est une
hypothèse de simulation, pas une donnée réelle de commerçant.

## Erreur sur les flux

{markdown_table(flow_summary.round(1))}

## Erreur sur le solde

{markdown_table(balance_summary.round(1))}

## Intervalles d'incertitude

Les intervalles P10-P90 sont calculés par simulation
à partir des résidus historiques du modèle Holt-Winters
appliqué au flux net.

Les résidus sont rééchantillonnés par blocs de
{BLOCK_SIZE} jours afin de préserver une partie de
leur structure temporelle.

{markdown_table(interval_summary.round(1))}

La couverture théorique visée est de 80 %.
La couverture observée peut être différente.

## Détection des alertes

Une alerte est considérée comme présente si le solde
passe sous {MIN_THRESHOLD} DA au moins une fois pendant
l'horizon évalué.

{markdown_table(alert_summary.round(3))}

- Précision : part des alertes prédites qui se réalisent.
- Rappel : part des situations réelles détectées.
- F1 : compromis entre précision et rappel.

## Fichiers produits

- resultats_flux.csv
- resultats_solde.csv
- resultats_intervalles.csv
- resultats_alertes.csv
- synthese_flux.csv
- synthese_solde.csv
- synthese_intervalles.csv
- synthese_alertes.csv

## Limites

- Les données sont synthétiques.
- Les origines se chevauchent : les résultats ne sont pas
  statistiquement indépendants.
- Le bootstrap repose sur les erreurs historiques et ne
  garantit pas une couverture de 80 %.
- Le calendrier lunaire et les événements futurs ne sont
  pas encore intégrés.
- Les résultats ne garantissent pas les performances
  sur des commerces réels.
"""

with open("README.md", "w", encoding="utf-8") as file:
    file.write(readme)

# ============================================================
# 10. AFFICHAGE FINAL
# ============================================================

print("\n" + "=" * 65)
print("ERREURS SUR LES FLUX")
print("=" * 65)
print(flow_summary.round(2).to_string(index=False))

print("\n" + "=" * 65)
print("ERREURS SUR LE SOLDE")
print("=" * 65)
print(balance_summary.round(2).to_string(index=False))

print("\n" + "=" * 65)
print("INTERVALLES P10-P90")
print("=" * 65)
print(interval_summary.round(2).to_string(index=False))

print("\n" + "=" * 65)
print("DÉTECTION DES ALERTES")
print("=" * 65)
print(alert_summary.round(3).to_string(index=False))

print("\nFichiers de résultats générés avec succès.")
