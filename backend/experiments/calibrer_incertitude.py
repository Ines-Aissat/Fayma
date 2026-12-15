
"""
Calibre les intervalles d'incertitude de Fayma avec des erreurs
de prévision hors échantillon (rolling-origin validation).

Entrée :
    historique_quotidien.csv

Sorties :
    banque_erreurs_30j.csv
    erreurs_hors_echantillon.csv
    validation_calibration.csv
"""

from pathlib import Path

import numpy as np
import pandas as pd
from statsmodels.tsa.holtwinters import ExponentialSmoothing


# ============================================================
# 1. PARAMÈTRES
# ============================================================

DOSSIER = Path(__file__).resolve().parent
FICHIER_HISTORIQUE = DOSSIER / "historique_quotidien.csv"

HORIZON = 30
SAISONNALITE = 7
ENTRAINEMENT_INITIAL = 365
PAS_ORIGINES = 7

N_SIMULATIONS = 2000
INITIAL_BALANCE = 150000
RANDOM_SEED = 42

# 75 % des données pour constituer la banque d'erreurs.
# Les 25 % restants servent à la validation indépendante.
N_VALIDATION_DEBUT = None


# ============================================================
# 2. CHARGEMENT ET PRÉPARATION DES DONNÉES
# ============================================================

def charger_historique():

    if not FICHIER_HISTORIQUE.exists():
        raise FileNotFoundError(
            f"Fichier introuvable : {FICHIER_HISTORIQUE}"
        )

    df = pd.read_csv(FICHIER_HISTORIQUE)

    colonnes_requises = {"date", "total_income", "total_expense"}

    if not colonnes_requises.issubset(df.columns):
        raise ValueError(
            "Colonnes nécessaires : date, total_income, total_expense"
        )

    df["date"] = pd.to_datetime(df["date"], errors="coerce")

    if df["date"].isna().any():
        raise ValueError("Certaines dates sont invalides.")

    df = df.sort_values("date").reset_index(drop=True)

    if df["date"].duplicated().any():
        raise ValueError("Des dates sont présentes plusieurs fois.")

    for col in ["total_income", "total_expense"]:
        df[col] = pd.to_numeric(df[col], errors="coerce")

        if df[col].isna().any():
            raise ValueError(f"Valeurs invalides dans {col}.")

    # Vérification de la continuité quotidienne.
    dates_attendues = pd.date_range(
        start=df["date"].min(),
        end=df["date"].max(),
        freq="D"
    )

    if len(dates_attendues) != len(df):
        raise ValueError(
            "L'historique contient des jours manquants. "
            "Il faut les examiner avant la calibration."
        )

    df["net_cashflow"] = (
        df["total_income"] - df["total_expense"]
    )

    return df


# ============================================================
# 3. MODÈLE HOLT-WINTERS
# ============================================================

def entrainer_et_prevoir(historique, horizon):

    modele = ExponentialSmoothing(
        historique,
        trend="add",
        seasonal="add",
        seasonal_periods=SAISONNALITE,
        initialization_method="estimated"
    )

    modele_ajuste = modele.fit(optimized=True)

    previsions = modele_ajuste.forecast(horizon)

    return np.asarray(previsions, dtype=float)


# ============================================================
# 4. CONSTITUTION DE LA BANQUE D'ERREURS
# ============================================================

def construire_banque_erreurs(net, dates, fin_calibration):

    chemins_erreurs = []
    lignes_erreurs = []

    origines = range(
        ENTRAINEMENT_INITIAL,
        fin_calibration - HORIZON + 1,
        PAS_ORIGINES
    )

    for origine in origines:

        historique = net[:origine]
        reel = net[origine:origine + HORIZON]

        if len(reel) != HORIZON:
            continue

        prevision = entrainer_et_prevoir(
            historique,
            HORIZON
        )

        erreurs = reel - prevision

        chemins_erreurs.append(erreurs)

        for delai in range(HORIZON):

            lignes_erreurs.append({
                "date_origine": dates[origine],
                "date_prevue": dates[origine + delai],
                "horizon_jour": delai + 1,
                "valeur_prevue": prevision[delai],
                "valeur_reelle": reel[delai],
                "erreur": erreurs[delai]
            })

    if len(chemins_erreurs) < 5:
        raise ValueError(
            "Pas assez de chemins d'erreurs pour calibrer "
            "le modèle. Il faut davantage d'historique."
        )

    banque = pd.DataFrame(
        chemins_erreurs,
        columns=[
            f"erreur_jour_{i + 1:02d}"
            for i in range(HORIZON)
        ]
    )

    banque.insert(
        0,
        "date_origine",
        [
            dates[i]
            for i in range(
                ENTRAINEMENT_INITIAL,
                fin_calibration - HORIZON + 1,
                PAS_ORIGINES
            )
        ][:len(banque)]
    )

    erreurs_df = pd.DataFrame(lignes_erreurs)

    return banque, erreurs_df


# ============================================================
# 5. VALIDATION INDÉPENDANTE DES INTERVALLES
# ============================================================

def valider_calibration(
    net,
    dates,
    banque,
    debut_validation
):

    rng = np.random.default_rng(RANDOM_SEED)

    chemins_banque = banque.drop(
        columns=["date_origine"]
    ).to_numpy(dtype=float)

    lignes_validation = []

    origines = range(
        debut_validation,
        len(net) - HORIZON + 1,
        PAS_ORIGINES
    )

    for origine in origines:

        historique = net[:origine]
        reel = net[origine:origine + HORIZON]

        prevision = entrainer_et_prevoir(
            historique,
            HORIZON
        )

        # Tirage de chemins d'erreurs déjà observés
        indices = rng.integers(
            0,
            len(chemins_banque),
            size=N_SIMULATIONS
        )

        erreurs_simulees = chemins_banque[indices]

        flux_simules = prevision[np.newaxis, :] + erreurs_simulees

        # Solde d'ouverture à cette origine
        solde_ouverture = (
            INITIAL_BALANCE + np.sum(net[:origine])
        )

        soldes_simules = (
            solde_ouverture
            + np.cumsum(flux_simules, axis=1)
        )

        p10 = np.percentile(soldes_simules, 10, axis=0)
        p50 = np.percentile(soldes_simules, 50, axis=0)
        p90 = np.percentile(soldes_simules, 90, axis=0)

        soldes_reels = (
            solde_ouverture + np.cumsum(reel)
        )

        for jour in range(HORIZON):

            lignes_validation.append({
                "date_origine": dates[origine],
                "date": dates[origine + jour],
                "horizon_jour": jour + 1,
                "solde_reel": soldes_reels[jour],
                "p10": p10[jour],
                "p50": p50[jour],
                "p90": p90[jour],
                "couvert": (
                    p10[jour]
                    <= soldes_reels[jour]
                    <= p90[jour]
                ),
                "largeur_intervalle": p90[jour] - p10[jour]
            })

    return pd.DataFrame(lignes_validation)


# ============================================================
# 6. EXÉCUTION PRINCIPALE
# ============================================================

def main():

    print("\n========== CALIBRATION DE FAYMA ==========\n")

    df = charger_historique()

    net = df["net_cashflow"].to_numpy(dtype=float)
    dates = df["date"].to_numpy()

    n = len(net)

    if n < ENTRAINEMENT_INITIAL + 2 * HORIZON:
        raise ValueError(
            "Historique trop court pour cette calibration."
        )

    debut_validation = int(n * 0.75)

    print(f"Nombre de jours : {n}")
    print(f"Début validation : {dates[debut_validation]}")
    print(f"Horizon : {HORIZON} jours")
    print(f"Pas entre origines : {PAS_ORIGINES} jours")

    # Construction de la banque d'erreurs
    print("\n[1/3] Construction de la banque d'erreurs...")

    banque, erreurs = construire_banque_erreurs(
        net,
        dates,
        debut_validation
    )

    banque.to_csv(
        DOSSIER / "banque_erreurs_30j.csv",
        index=False
    )

    erreurs.to_csv(
        DOSSIER / "erreurs_hors_echantillon.csv",
        index=False
    )

    print(f"Chemins d'erreurs collectés : {len(banque)}")

    # Validation indépendante
    print("\n[2/3] Validation indépendante...")

    validation = valider_calibration(
        net,
        dates,
        banque,
        debut_validation
    )

    validation.to_csv(
        DOSSIER / "validation_calibration.csv",
        index=False
    )

    # Résultats
    print("\n[3/3] Résultats de calibration...")

    couverture = validation["couvert"].mean() * 100

    largeur_moyenne = (
        validation["largeur_intervalle"].mean()
    )

    mae_mediane = np.mean(
        np.abs(
            validation["solde_reel"]
            - validation["p50"]
        )
    )

    print(f"\nNombre de points évalués : {len(validation)}")
    print(f"Couverture P10-P90 : {couverture:.2f} %")
    print(f"Couverture cible : 80 %")
    print(f"Largeur moyenne des intervalles : {largeur_moyenne:,.2f} DA")
    print(f"MAE du solde médian : {mae_mediane:,.2f} DA")

    print("\nFichiers créés :")
    print("- banque_erreurs_30j.csv")
    print("- erreurs_hors_echantillon.csv")
    print("- validation_calibration.csv")

    print("\n========== CALIBRATION TERMINÉE ==========")


if __name__ == "__main__":
    main()
