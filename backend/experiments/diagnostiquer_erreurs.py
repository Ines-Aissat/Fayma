
import pandas as pd
import numpy as np
from statsmodels.tsa.holtwinters import ExponentialSmoothing

# 1. Chargement des données
historique = pd.read_csv(
    "historique_quotidien.csv",
    parse_dates=["date"]
).sort_values("date")

calendrier = pd.read_csv(
    "calendrier_evenements.csv",
    parse_dates=["date"]
)

# 2. Origine à examiner
ORIGINE = pd.Timestamp("2026-11-12")
HORIZON = 30

train = historique[historique["date"] < ORIGINE].copy()
futur = historique[
    (historique["date"] >= ORIGINE) &
    (historique["date"] < ORIGINE + pd.Timedelta(days=HORIZON))
].copy()

train["net"] = train["total_income"] - train["total_expense"]
futur["net_reel"] = futur["total_income"] - futur["total_expense"]

# 3. Entraînement Holt-Winters
modele = ExponentialSmoothing(
    train["net"],
    trend="add",
    seasonal="add",
    seasonal_periods=7
).fit(optimized=True)

futur["net_prevu"] = modele.forecast(HORIZON).values

# 4. Calcul des erreurs
futur["erreur"] = futur["net_prevu"] - futur["net_reel"]

# 5. Récupération des événements calendaires
evenements = (
    calendrier.groupby("date")["evenement"]
    .agg(lambda x: " | ".join(x.astype(str).unique()))
    .reset_index()
)

futur = futur.merge(evenements, on="date", how="left")
futur["evenement"] = futur["evenement"].fillna("Aucun")

# 6. Affichage
colonnes = [
    "date",
    "total_income",
    "total_expense",
    "net_reel",
    "net_prevu",
    "erreur",
    "evenement"
]

print("\n===== COMPARAISON DES FLUX =====\n")
print(futur[colonnes].round(0).to_string(index=False))

print("\n===== BILAN =====")
print(f"Erreur moyenne : {futur['erreur'].mean():,.0f} DA")
print(f"MAE : {futur['erreur'].abs().mean():,.0f} DA")
print(f"Erreur cumulée : {futur['erreur'].sum():,.0f} DA")

print("\n===== PLUS GRANDES ERREURS =====")
print(
    futur.assign(erreur_abs=futur["erreur"].abs())
    .nlargest(10, "erreur_abs")[colonnes]
    .round(0)
    .to_string(index=False)
)
