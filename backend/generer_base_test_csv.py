
import csv
import random
import math
from datetime import date, timedelta

# ==========================================
# FAYMA - GENERATEUR DE DONNEES SYNTHETIQUES
# Historique commercial de 2 ans
# ==========================================

random.seed(42)

DUREE = 730
FICHIER_SORTIE = "base_test_fayma.csv"

AUJOURDHUI = date.today()
DATE_DEBUT = AUJOURDHUI - timedelta(days=DUREE - 1)

transactions = []

# Paramètres du commerce
CA_JOURNALIER_BASE = 75000

# Bruit commercial évolutif
bruit_precedent = 1.0

# Accumulation des ventes depuis le dernier achat fournisseur
ventes_depuis_achat = 0
jours_depuis_achat = 0

# Création de périodes perturbées
periodes_creuses = []
periodes_fortes = []

for _ in range(7):
    debut = random.randint(0, DUREE - 20)
    duree = random.randint(4, 12)
    periodes_creuses.append((debut, debut + duree))

for _ in range(8):
    debut = random.randint(0, DUREE - 15)
    duree = random.randint(3, 8)
    periodes_fortes.append((debut, debut + duree))


def facteur_periode(index):
    facteur = 1.0

    for debut, fin in periodes_creuses:
        if debut <= index <= fin:
            facteur *= 0.65

    for debut, fin in periodes_fortes:
        if debut <= index <= fin:
            facteur *= 1.45

    return facteur


def ajouter_transaction(jour, type_transaction, montant, libelle):
    transactions.append({
        "date": jour.isoformat(),
        "type": type_transaction,
        "amount": max(1, round(montant)),
        "label": libelle
    })


# ==========================================
# GENERATION JOUR PAR JOUR
# ==========================================

for i in range(DUREE):

    jour = DATE_DEBUT + timedelta(days=i)
    jour_semaine = jour.weekday()
    mois = jour.month

    # 1. Tendance commerciale progressive
    tendance = 1 + (0.00035 * i)

    # 2. Saisonnalité mensuelle
    saison_mensuelle = {
        1: 0.88,
        2: 0.93,
        3: 1.05,
        4: 1.00,
        5: 1.04,
        6: 1.08,
        7: 1.12,
        8: 0.91,
        9: 1.03,
        10: 1.06,
        11: 0.97,
        12: 1.18
    }

    facteur_mois = saison_mensuelle[mois]

    # 3. Saisonnalité hebdomadaire
    facteur_semaine = {
        0: 0.90,  # Lundi
        1: 0.95,  # Mardi
        2: 1.00,  # Mercredi
        3: 1.18,  # Jeudi
        4: 0.88,  # Vendredi
        5: 1.25,  # Samedi
        6: 0.98   # Dimanche
    }[jour_semaine]

    # 4. Bruit autocorrélé : les bonnes et mauvaises
    # périodes ont tendance à durer plusieurs jours
    innovation = random.gauss(0, 0.13)

    bruit_precedent = (
        0.65 * bruit_precedent
        + 0.35 * (1 + innovation)
    )

    bruit_precedent = max(0.55, min(1.5, bruit_precedent))

    # 5. Périodes exceptionnellement fortes ou faibles
    facteur_special = facteur_periode(i)

    # 6. Calcul du chiffre d'affaires journalier
    ca_journalier = (
        CA_JOURNALIER_BASE
        * tendance
        * facteur_mois
        * facteur_semaine
        * bruit_precedent
        * facteur_special
    )

    # Quelques journées exceptionnellement mauvaises
    if random.random() < 0.025:
        ca_journalier *= random.uniform(0.15, 0.45)

    # Quelques journées exceptionnellement bonnes
    if random.random() < 0.035:
        ca_journalier *= random.uniform(1.5, 2.3)

    ca_journalier *= random.uniform(0.90, 1.10)
    ca_journalier = max(0, ca_journalier)

    # ======================================
    # REVENUS : plusieurs ventes par jour
    # ======================================

    nombre_ventes = random.randint(7, 18)

    if ca_journalier < 25000:
        nombre_ventes = random.randint(2, 6)

    if ca_journalier > 110000:
        nombre_ventes = random.randint(15, 25)

    # Répartition du CA en transactions individuelles
    poids = [random.uniform(0.4, 1.8) for _ in range(nombre_ventes)]
    total_poids = sum(poids)

    for p in poids:
        montant = ca_journalier * p / total_poids

        ajouter_transaction(
            jour,
            "income",
            montant,
            "Ventes"
        )

    ventes_depuis_achat += ca_journalier

    # ======================================
    # DEPENSES : APPROVISIONNEMENT
    # ======================================

    jours_depuis_achat += 1

    # Approvisionnement irrégulier tous les 2 à 4 jours
    if jours_depuis_achat >= random.randint(2, 4):

        montant_achat = ventes_depuis_achat * random.uniform(0.48, 0.62)

        # Parfois, achat important de stock
        if random.random() < 0.12:
            montant_achat *= random.uniform(1.3, 1.7)

        ajouter_transaction(
            jour,
            "expense",
            montant_achat,
            "Fournisseurs"
        )

        ventes_depuis_achat = 0
        jours_depuis_achat = 0

    # ======================================
    # DEPENSES QUOTIDIENNES
    # ======================================

    # Transport et petites charges
    if random.random() < 0.65:
        ajouter_transaction(
            jour,
            "expense",
            random.randint(500, 3500),
            "Transport et logistique"
        )

    # Emballages et consommables
    if random.random() < 0.35:
        ajouter_transaction(
            jour,
            "expense",
            random.randint(500, 4000),
            "Consommables"
        )

    # ======================================
    # CHARGES PERIODIQUES
    # ======================================

    # Loyer
    if jour.day == 1:
        ajouter_transaction(
            jour,
            "expense",
            random.randint(42000, 48000),
            "Loyer"
        )

    # Salaires
    if jour.day == 5:
        ajouter_transaction(
            jour,
            "expense",
            random.randint(32000, 38000),
            "Salaires"
        )

    # Electricité et eau
    if jour.day == 10:
        ajouter_transaction(
            jour,
            "expense",
            random.randint(7000, 15000),
            "Electricite et eau"
        )

    # ======================================
    # EVENEMENTS EXCEPTIONNELS
    # ======================================

    if random.random() < 0.012:
        ajouter_transaction(
            jour,
            "expense",
            random.randint(8000, 30000),
            "Reparation exceptionnelle"
        )

    if random.random() < 0.008:
        ajouter_transaction(
            jour,
            "income",
            random.randint(15000, 45000),
            "Vente exceptionnelle"
        )


# ==========================================
# EXPORT CSV
# ==========================================

transactions.sort(key=lambda x: x["date"])

with open(
    FICHIER_SORTIE,
    "w",
    newline="",
    encoding="utf-8-sig"
) as fichier:

    colonnes = ["date", "type", "amount", "label"]

    writer = csv.DictWriter(
        fichier,
        fieldnames=colonnes
    )

    writer.writeheader()
    writer.writerows(transactions)


# ==========================================
# STATISTIQUES
# ==========================================

revenus = sum(
    t["amount"] for t in transactions
    if t["type"] == "income"
)

depenses = sum(
    t["amount"] for t in transactions
    if t["type"] == "expense"
)

print("\n========== FAYMA ==========")
print("Base de test générée !")
print(f"Période : {DATE_DEBUT} -> {AUJOURDHUI}")
print(f"Durée : {DUREE} jours")
print(f"Transactions : {len(transactions)}")
print(f"Revenus : {revenus:,.0f} DA")
print(f"Dépenses : {depenses:,.0f} DA")
print(f"Résultat net : {revenus - depenses:,.0f} DA")
print(f"Fichier : {FICHIER_SORTIE}")
print("===========================\n")
