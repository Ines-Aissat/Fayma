
import pandas as pd

df = pd.read_csv("validation_calibration.csv")

df["erreur_solde"] = df["p50"] - df["solde_reel"]

print("\n===== EVOLUTION DE L'ERREUR PAR HORIZON =====")

for origine, groupe in df.groupby("date_origine"):
    groupe = groupe.sort_values("horizon_jour").copy()

    # Variation de l'erreur de solde entre deux jours.
    # Cela approxime l'erreur sur le flux net quotidien.
    groupe["erreur_flux"] = groupe["erreur_solde"].diff()

    print(f"\nOrigine : {origine}")
    print(
        groupe.groupby(
            pd.cut(
                groupe["horizon_jour"],
                bins=[0, 7, 14, 21, 30],
                labels=["J1-J7", "J8-J14", "J15-J21", "J22-J30"]
            ),
            observed=False
        ).agg(
            erreur_solde_moyenne=("erreur_solde", "mean"),
            erreur_flux_moyenne=("erreur_flux", "mean")
        ).round(0).to_string()
    )

print("\n===== ERREUR DE FLUX MOYENNE PAR TRANCHE =====")

df["erreur_flux"] = (
    df.sort_values(["date_origine", "horizon_jour"])
      .groupby("date_origine")["erreur_solde"]
      .diff()
)

df["tranche"] = pd.cut(
    df["horizon_jour"],
    bins=[0, 7, 14, 21, 30],
    labels=["J1-J7", "J8-J14", "J15-J21", "J22-J30"]
)

print(
    df.groupby("tranche", observed=False)["erreur_flux"]
      .agg(["mean", "median", "std"])
      .round(0)
      .to_string()
)
