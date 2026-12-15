
import pandas as pd

historique = pd.read_csv(
    "historique_quotidien.csv",
    parse_dates=["date"]
).sort_values("date")

ORIGINE = pd.Timestamp("2026-11-12")
HORIZON = 30

historique["net"] = (
    historique["total_income"] -
    historique["total_expense"]
)

train = historique[historique["date"] < ORIGINE].copy()

futur = historique[
    (historique["date"] >= ORIGINE) &
    (historique["date"] < ORIGINE + pd.Timedelta(days=HORIZON))
].copy()

# Recalcul des prévisions
from statsmodels.tsa.holtwinters import ExponentialSmoothing

modele = ExponentialSmoothing(
    train["net"],
    trend="add",
    seasonal="add",
    seasonal_periods=7
).fit(optimized=True)

futur["net_prevu"] = modele.forecast(HORIZON).values

jours = {
    0: "Lundi",
    1: "Mardi",
    2: "Mercredi",
    3: "Jeudi",
    4: "Vendredi",
    5: "Samedi",
    6: "Dimanche"
}

train["jour"] = train["date"].dt.dayofweek
futur["jour"] = futur["date"].dt.dayofweek

print("\n===== FLUX MOYEN PAR JOUR DE SEMAINE =====")

for numero, nom in jours.items():

    historique_moyen = train.loc[
        train["jour"] == numero, "net"
    ].mean()

    reel = futur.loc[
        futur["jour"] == numero, "net"
    ].mean()

    prevu = futur.loc[
        futur["jour"] == numero, "net_prevu"
    ].mean()

    print(
        f"{nom:10} | "
        f"Historique : {historique_moyen:>10,.0f} DA | "
        f"Réel : {reel:>10,.0f} DA | "
        f"Prévu : {prevu:>10,.0f} DA"
    )

print("\n===== VARIABILITÉ DES FLUX RÉELS =====")

print(
    futur.groupby("jour")["net"]
    .agg(["count", "mean", "std", "min", "max"])
    .round(0)
    .to_string()
)
