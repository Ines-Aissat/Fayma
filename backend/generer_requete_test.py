
import json
import pandas as pd
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "experiments"


# Normalisation des anciennes catégories
CATEGORY_ALIASES = {
    "abonnement": "charges",
    "salaire": "salaires",
    "cotisations": "charges",
    "ventes": "vente",
    "fournisseurs": "fournisseur",
    "transport": "charges",
    "autres": "autre",
    "prelevement": "autre",
    "crédit client": "credit_client",
    "crédit_client": "credit_client",
    "impôts et taxes": "impots_taxes",
    "impots et taxes": "impots_taxes",
}


def normalize_category(value):
    if pd.isna(value):
        raise ValueError("Une catégorie est manquante dans le CSV.")

    category = str(value).strip().lower()

    return CATEGORY_ALIASES.get(category, category)


# 1. Charger les transactions historiques
transactions = pd.read_csv(
    DATA_DIR / "historique_transactions.csv",
    parse_dates=["date"]
)

transactions = transactions.sort_values("date")

# Garder les 60 derniers jours
last_date = transactions["date"].max()
start_date = last_date - pd.Timedelta(days=59)

transactions = transactions[
    transactions["date"] >= start_date
]

transactions_json = []

for row in transactions.itertuples():
    transactions_json.append({
        "date": row.date.strftime("%Y-%m-%d"),
        "type": row.type,
        "amount": float(row.amount),
        "label": str(row.label),
        "category": normalize_category(row.category)
    })


# 2. Charger les événements futurs
events = pd.read_csv(
    DATA_DIR / "evenements_futurs.csv",
    parse_dates=["date"]
)

end_forecast = last_date + pd.Timedelta(days=30)

events = events[
    (events["date"] > last_date)
    & (events["date"] <= end_forecast)
]

def infer_event_category(label):
    label = str(label).lower()

    if "loyer" in label:
        return "loyer"
    elif "salaire" in label:
        return "salaires"
    elif "fournisseur" in label or "grossiste" in label:
        return "fournisseur"
    elif "client" in label or "règlement" in label:
        return "credit_client"
    elif any(word in label for word in ["eau", "gaz", "électricité", "internet"]):
        return "charges"
    elif any(word in label for word in ["impôt", "taxe", "tva"]):
        return "impots_taxes"
    else:
        return "autre"

events_json = []

for row in events.itertuples():
    events_json.append({
        "date": row.date.strftime("%Y-%m-%d"),
        "type": row.type,
        "amount": float(row.amount),
        "label": str(row.label),
        "category": (
            normalize_category(row.category)
            if hasattr(row, "category") and pd.notna(row.category)
            else infer_event_category(row.label)
        ),        "recurrence": "none",
        "end_date": None,
        "delay_days": 0
    })


# 3. Construire la requête API
payload = {
    "initial_balance": 150000,
    "min_threshold": 50000,
    "horizon_days": 30,
    "transactions": transactions_json,
    "planned_events": events_json
}


# 4. Enregistrer le JSON
output_file = BASE_DIR / "request_test.json"

with open(output_file, "w", encoding="utf-8") as file:
    json.dump(payload, file, ensure_ascii=False, indent=2)


print("Requête de test générée avec succès !")
print(f"Transactions : {len(transactions_json)}")
print(f"Événements futurs : {len(events_json)}")
print(f"Dernière date historique : {last_date.date()}")
print(f"Fichier : {output_file}")
