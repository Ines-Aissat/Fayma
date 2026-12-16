from pathlib import Path

import numpy as np
import pandas as pd


CALIBRATION_FILE = (
    Path(__file__).resolve().parents[1]
    / "data"
    / "calibration_incertitude.csv"
)


def apply_balance_intervals(forecast: pd.DataFrame, horizon_days: int):
    """
    Ajoute des bornes empiriques P10-P90 au solde prévisionnel.

    Les quantiles proviennent des erreurs de prévision hors échantillon
    enregistrées dans calibration_incertitude.csv.
    """
    if not CALIBRATION_FILE.exists():
        raise FileNotFoundError(
            f"Fichier de calibration introuvable : {CALIBRATION_FILE}"
        )

    calibration = pd.read_csv(CALIBRATION_FILE)
    required = {"horizon", "day", "error_p10", "error_p90"}
    if not required.issubset(calibration.columns):
        raise ValueError(
            "Le fichier de calibration ne contient pas les colonnes attendues."
        )

    calibration = calibration[calibration["horizon"] == horizon_days]
    calibration = calibration.sort_values("day").reset_index(drop=True)

    if len(calibration) != horizon_days:
        raise ValueError(
            f"Calibration incomplète pour l'horizon {horizon_days} jours."
        )

    if calibration["day"].tolist() != list(range(1, horizon_days + 1)):
        raise ValueError(
            f"Les jours de calibration sont incomplets pour l'horizon {horizon_days}."
        )

    result = forecast.copy()
    errors_p10 = calibration["error_p10"].to_numpy(dtype=float)
    errors_p90 = calibration["error_p90"].to_numpy(dtype=float)

    if not np.isfinite(errors_p10).all() or not np.isfinite(errors_p90).all():
        raise ValueError("La calibration contient des valeurs non numériques.")

    predicted = result["predicted_balance"].to_numpy(dtype=float)
    result["balance_p10"] = predicted + errors_p10
    result["balance_p90"] = predicted + errors_p90

    return result
