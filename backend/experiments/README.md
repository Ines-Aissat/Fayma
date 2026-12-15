# Fayma - Évaluation des modèles

## Données

- Transactions : 98,836
- Jours : 730
- Période : 2025-01-01 au 2026-12-31
- Entraînement initial : 365 jours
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
est fixé à 150000 DA.

Pour chaque origine, le solde de départ est calculé en
ajoutant au solde de référence tous les flux nets
historiques antérieurs à cette origine.

Le seuil d'alerte est fixé à 50000 DA.

Cette simulation permet de tester les alertes et les
prévisions de solde. Le solde de référence est une
hypothèse de simulation, pas une donnée réelle de commerçant.

## Erreur sur les flux

| horizon | flux | modele | MAE | RMSE | WAPE_pct |
| --- | --- | --- | --- | --- | --- |
| 7 | Dépenses | Baseline | 13740.5 | 20123.7 | 34.0 |
| 7 | Dépenses | Holt-Winters | 11465.3 | 15839.8 | 28.2 |
| 7 | Flux net | Baseline | 15818.2 | 20361.3 | 68.6 |
| 7 | Flux net | HW flux séparés | 13283.7 | 16943.4 | 57.0 |
| 7 | Flux net | Holt-Winters | 12254.5 | 15689.7 | 52.1 |
| 7 | Revenus | Baseline | 10670.4 | 13395.9 | 25.9 |
| 7 | Revenus | Holt-Winters | 8122.9 | 10211.9 | 19.6 |
| 30 | Dépenses | Baseline | 14494.1 | 22038.2 | 36.0 |
| 30 | Dépenses | Holt-Winters | 11620.0 | 17305.8 | 29.0 |
| 30 | Flux net | Baseline | 16953.0 | 22496.7 | 71.5 |
| 30 | Flux net | HW flux séparés | 13440.0 | 18008.2 | 56.3 |
| 30 | Flux net | Holt-Winters | 12371.4 | 16936.1 | 51.5 |
| 30 | Revenus | Baseline | 11165.2 | 14660.1 | 26.8 |
| 30 | Revenus | Holt-Winters | 8722.2 | 11655.6 | 20.9 |

## Erreur sur le solde

| horizon | modele | MAE_solde | RMSE_solde | erreur_solde_final |
| --- | --- | --- | --- | --- |
| 7 | Baseline | 28223.7 | 32908.5 | 34278.2 |
| 7 | HW flux net | 21838.1 | 24970.2 | 24471.6 |
| 7 | HW flux séparés | 27638.8 | 32364.1 | 41542.2 |
| 30 | Baseline | 70965.7 | 82350.1 | 115651.5 |
| 30 | HW flux net | 36102.6 | 42512.0 | 52565.5 |
| 30 | HW flux séparés | 82463.8 | 96452.4 | 146281.3 |

## Intervalles d'incertitude

Les intervalles P10-P90 sont calculés par simulation
à partir des résidus historiques du modèle Holt-Winters
appliqué au flux net.

Les résidus sont rééchantillonnés par blocs de
7 jours afin de préserver une partie de
leur structure temporelle.

| horizon | coverage_pct | largeur_moyenne |
| --- | --- | --- |
| 7 | 75.3 | 59103.2 |
| 30 | 78.9 | 117315.6 |

La couverture théorique visée est de 80 %.
La couverture observée peut être différente.

## Détection des alertes

Une alerte est considérée comme présente si le solde
passe sous 50000 DA au moins une fois pendant
l'horizon évalué.

| horizon | modele | precision | recall | f1 | tp | fp | fn | tn |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 7 | HW flux séparés | 0.0 | 0.0 | 0.0 | 0 | 0 | 0 | 48 |
| 7 | HW flux net | 0.0 | 0.0 | 0.0 | 0 | 0 | 0 | 48 |
| 7 | Baseline | 0.0 | 0.0 | 0.0 | 0 | 0 | 0 | 48 |
| 30 | HW flux séparés | 0.0 | 0.0 | 0.0 | 0 | 0 | 0 | 48 |
| 30 | HW flux net | 0.0 | 0.0 | 0.0 | 0 | 0 | 0 | 48 |
| 30 | Baseline | 0.0 | 0.0 | 0.0 | 0 | 0 | 0 | 48 |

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
