
"""Fayma - Génération de 24 mois de données synthétiques.
Aucun commerçant réel. Graine fixe pour reproductibilité.
"""
import os
import numpy as np
import pandas as pd

OUT = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(20262025)

dates = pd.date_range("2025-01-01", "2026-12-31")
day = pd.Timedelta(days=1)
D = pd.Timestamp
date_strings = dates.strftime("%Y-%m-%d")

# ============================================================
# 1. CALENDRIER
# ============================================================

# Dates 2025-2026 utilisées pour la simulation.
# Les dates religieuses restent susceptibles de confirmation officielle.
RAMADAN = {
    2025: (D("2025-03-01"), D("2025-03-31")),
    2026: (D("2026-02-19"), D("2026-03-20")),
    2027: (D("2027-02-08"), D("2027-03-10")),
}
ADHA = {
    2025: D("2025-06-06"),
    2026: D("2026-05-27"),
    2027: D("2027-05-16"),
}
MAWLID = {
    2025: D("2025-09-04"),
    2026: D("2026-08-25"),
}
RENTREE = {
    2025: D("2025-09-21"),
    2026: D("2026-09-21"),
}

# Un jour peut maintenant contenir PLUSIEURS événements.
CAL = {}

def add_event(date, event):
    CAL.setdefault(pd.Timestamp(date), set()).add(event)

def add_period(start, end, event):
    for d in pd.date_range(start, end):
        add_event(d, event)

for year, (start, fitr) in RAMADAN.items():
    add_period(start - 10 * day, start - day, "avant_ramadan")
    add_period(start, fitr - 1 * day, "ramadan")
    add_period(fitr - 6 * day, fitr - day, "avant_aid_fitr")

    for i in range(3):
        add_event(fitr + i * day, f"aid_fitr_j{i+1}")

    add_period(fitr + 3 * day, fitr + 9 * day, "apres_ramadan")

for year, adha in ADHA.items():
    add_period(adha - 7 * day, adha - day, "avant_aid_adha")
    for i in range(3):
        add_event(adha + i * day, f"aid_adha_j{i+1}")

for year, date in MAWLID.items():
    add_period(date - 3 * day, date, "mawlid")

for year, date in RENTREE.items():
    add_period(date - 7 * day, date + 10 * day, "rentree")

for year in (2025, 2026, 2027):
    add_period(D(f"{year}-01-11"), D(f"{year}-01-12"), "yennayer")

    # Été : période complète, sans remplacer les autres événements.
    add_period(D(f"{year}-07-01"), D(f"{year}-08-31"), "ete")

EFFECT = {
    "avant_ramadan": 1.18,
    "ramadan": 1.09,
    "avant_aid_fitr": 1.25,
    "aid_fitr_j1": 0.0,
    "aid_fitr_j2": 0.30,
    "aid_fitr_j3": 0.70,
    "apres_ramadan": 0.89,
    "avant_aid_adha": 1.13,
    "aid_adha_j1": 0.0,
    "aid_adha_j2": 0.25,
    "aid_adha_j3": 0.62,
    "mawlid": 1.10,
    "rentree": 1.08,
    "yennayer": 1.12,
    "ete": 0.96,
}

def events_of(d):
    return CAL.get(pd.Timestamp(d), set())

def event_factor(events, noise=1.0):
    """Combine les effets sans écraser les événements qui se chevauchent."""
    factor = 1.0
    for event in events:
        factor *= EFFECT.get(event, 1.0)
    return factor * noise

# ============================================================
# 2. CATALOGUE DES PRODUITS
# ============================================================

P = {
    "Lait en sachet 1L": (25,13,.92,"lait",4,1),
    "Pain amélioré": (15,17,.87,"pain",8,0),
    "Eau minérale 1,5L": (35,9,.80,"boissons",6,0),
    "Boisson gazeuse 1L": (90,6,.82,"boissons",3,0),
    "Jus 1L": (125,2.5,.82,"boissons",2,0),
    "Huile 1L": (125,1.6,.95,"gros",2,1),
    "Huile 5L": (650,.8,.95,"gros",1,1),
    "Sucre 1kg": (95,3,.94,"gros",3,1),
    "Semoule 5kg": (300,1,.91,"gros",1,0),
    "Farine 1kg": (60,2,.90,"gros",3,0),
    "Pâtes 500g": (65,3,.83,"gros",4,0),
    "Riz 1kg": (215,.9,.84,"gros",2,0),
    "Lentilles 1kg": (230,.6,.84,"gros",2,0),
    "Pois chiches 1kg": (280,.5,.84,"gros",2,0),
    "Café 250g": (340,2.2,.85,"gros",2,0),
    "Thé 125g": (155,.8,.82,"gros",1,0),
    "Concentré de tomate": (175,1.6,.84,"gros",2,0),
    "Conserve de thon": (220,1.5,.83,"gros",3,0),
    "Frik 500g": (200,.15,.84,"gros",2,0),
    "Dattes 500g": (300,.25,.82,"gros",2,0),
    "Feuilles de dioul": (70,.15,.82,"pain",3,0),
    "Lben 1L": (70,1.2,.87,"lait",2,0),
    "Biscuits": (50,6,.80,"gros",5,0),
    "Chocolat tablette": (135,1.5,.80,"gros",2,0),
    "Œufs (unité)": (20,4,.88,"lait",15,0),
    "Yaourt": (30,5,.84,"lait",8,0),
    "Fromage en portions": (200,2,.85,"lait",2,0),
    "Savon": (85,1.2,.80,"menage",3,0),
    "Lessive 1kg": (320,.8,.83,"menage",1,0),
    "Eau de javel 1L": (80,1,.80,"menage",2,0),
    "Liquide vaisselle": (155,.8,.81,"menage",1,0),
    "Couches (paquet)": (920,.25,.88,"menage",1,0),
}

names = list(P)
W0 = np.array([P[n][1] for n in names], dtype=float)

# Lundi à dimanche. Vendredi = indice 4.
# Le coefficient 0.74 représente une activité plus faible,
# pas une fermeture obligatoire.
DOW = {
    0: .93, 1: .92, 2: .98, 3: 1.18,
    4: .74, 5: 1.12, 6: 1.02
}

def mix(d, events):
    w = W0.copy()

    def boost(items, factor):
        for item in items:
            w[names.index(item)] *= factor

    if events & {"avant_ramadan", "ramadan"}:
        boost(["Frik 500g", "Feuilles de dioul"], 9)
        boost(["Dattes 500g"], 6)
        boost(["Lben 1L", "Pois chiches 1kg"], 2.5)
        boost(
            ["Huile 1L", "Huile 5L", "Sucre 1kg",
             "Semoule 5kg", "Concentré de tomate"], 1.6
        )

    if "avant_aid_fitr" in events:
        boost(
            ["Farine 1kg", "Sucre 1kg", "Huile 1L",
             "Semoule 5kg", "Chocolat tablette", "Café 250g"], 2.2
        )

    if "avant_aid_adha" in events:
        boost(
            ["Huile 5L", "Boisson gazeuse 1L",
             "Eau minérale 1,5L", "Concentré de tomate",
             "Pois chiches 1kg"], 1.7
        )

    if "rentree" in events:
        boost(
            ["Biscuits", "Jus 1L",
             "Fromage en portions", "Chocolat tablette"], 1.45
        )

    if d.month in (6, 7, 8):
        boost(
            ["Eau minérale 1,5L", "Boisson gazeuse 1L", "Jus 1L"], 1.6
        )

    if d.month in (11, 12, 1, 2):
        boost(
            ["Café 250g", "Thé 125g", "Semoule 5kg", "Lentilles 1kg"], 1.35
        )

    if D("2025-11-03") <= d <= D("2025-11-22"):
        boost(["Lait en sachet 1L"], .35)

    return w / w.sum()

def basket(d, events, weights):
    mean = 1.35 * (
        1.25 if events & {"avant_ramadan", "avant_aid_fitr"} else 1.0
    )
    k = min(1 + rng.poisson(mean), 8)

    items = []
    amount = 0
    costs = {}

    selected = rng.choice(
        len(names), size=k, replace=False, p=weights
    )

    for i in selected:
        price, _, ratio, supplier, qmax, regulated = P[names[i]]

        if d.year == 2026 and not regulated:
            price = 5 * round(price * 1.03 / 5)

        if supplier == "pain" or names[i].startswith("Œufs"):
            quantity = int(rng.integers(1, qmax + 1))
        else:
            quantity = min(int(rng.geometric(.62)), qmax)

        items.append(f"{names[i]} x{quantity}")
        amount += price * quantity
        costs[supplier] = costs.get(supplier, 0) + price * quantity * ratio

    return ", ".join(items), amount, costs

# ============================================================
# 3. FERMETURES ET ALÉAS
# ============================================================

# Les jours de l'Aïd el-Fitr J1 et de l'Aïd el-Adha J1 sont fermés.
# Les autres vendredis restent potentiellement ouverts.
open_days = [
    d for d in dates
    if not (events_of(d) & {"aid_fitr_j1", "aid_adha_j1"})
]

CLOSED = set(pd.Timestamp(x) for x in rng.choice(open_days, 7, replace=False))
CLOSED |= {
    d for d in dates
    if events_of(d) & {"aid_fitr_j1", "aid_adha_j1"}
}

remaining = [d for d in open_days if d not in CLOSED]
BAD = set(pd.Timestamp(x) for x in rng.choice(remaining, 24, replace=False))
remaining = [d for d in remaining if d not in BAD]
GOOD = set(pd.Timestamp(x) for x in rng.choice(remaining, 18, replace=False))

year_noise = {
    (y, e): rng.lognormal(0, .06)
    for y in (2025, 2026)
    for e in EFFECT
}
month_pay = {
    (y, m): rng.uniform(1.00, 1.13)
    for y in (2025, 2026)
    for m in range(1, 13)
}

# ============================================================
# 4. CHARGES FIXES
# ============================================================

tx = []

def add(d, typ, amount, label, category):
    tx.append((
        pd.Timestamp(d).strftime("%Y-%m-%d"),
        typ,
        int(round(amount)),
        label,
        category
    ))

def next_open(d):
    """Décale uniquement les jours de fermeture réelle.
    Le vendredi n'est PAS considéré comme fermé.
    """
    d = pd.Timestamp(d)
    while d in CLOSED:
        d += day
    return d

fixed = {}

def plan(d, amount, label, category):
    d = next_open(D(d))
    if d <= dates[-1]:
        fixed.setdefault(d, []).append((amount, label, category))

MONTHS = (
    "janvier février mars avril mai juin juillet "
    "août septembre octobre novembre décembre"
).split()

for year, rent, salary in (
    (2025, 32000, 27000),
    (2026, 35000, 30000)
):
    for month in range(1, 13):
        plan(
            f"{year}-{month:02d}-03", rent,
            f"Loyer du local - {MONTHS[month-1]} {year}", "loyer"
        )
        plan(
            f"{year}-{month:02d}-12", 2600,
            "Abonnement téléphone et internet", "abonnement"
        )
        plan(
            f"{year}-{month:02d}-27", salary,
            f"Salaire employé - {MONTHS[month-1]} {year}", "salaire"
        )
        plan(
            f"{year}-{month:02d}-28", round(salary * .35),
            f"Cotisations sociales - {MONTHS[month-1]} {year}",
            "cotisations"
        )

    quarterly_bills = [
        (1, 19800, 1650),
        (4, 17200, 1580),
        (7, 21400, 2050),
        (10, 29600, 2420)
    ]

    for quarter, (month, electricity, water) in enumerate(
        quarterly_bills, 1
    ):
        multiplier = 1.0 if year == 2025 else 1.02

        plan(
            f"{year}-{month:02d}-15",
            int(electricity * multiplier * rng.uniform(.93, 1.08)),
            f"Facture Sonelgaz T{quarter} {year}", "électricité"
        )
        plan(
            f"{year}-{month:02d}-21",
            int(water * multiplier * rng.uniform(.9, 1.1)),
            f"Facture d'eau T{quarter} {year}", "eau"
        )

for date, amount, label in [
    ("2025-02-09", 5200, "Remplacement balance électronique"),
    ("2025-07-23", 18500, "Panne réfrigérateur (canicule)"),
    ("2025-10-08", 7400, "Réparation rideau métallique"),
    ("2026-01-19", 3800, "Dégât des eaux - petite réparation"),
    ("2026-06-30", 23000, "Panne congélateur - compresseur"),
    ("2026-09-09", 6800, "Remplacement étagères"),
]:
    plan(date, amount, label, "autres")

# ============================================================
# 5. FOURNISSEURS ET GÉNÉRATION DES TRANSACTIONS
# ============================================================

SUPPLIERS = {
    "gros": ("Grossiste alimentation générale", {6, 2}, 15000),
    "boissons": ("Distributeur de boissons", {0}, 6000),
    "lait": ("Fournisseur produits laitiers et œufs", {5, 1}, 4000),
    "pain": ("Règlement hebdomadaire boulanger", {3}, 1000),
    "menage": ("Grossiste produits ménagers", {2}, 9000),
}

due = {
    "gros": 40000,
    "boissons": 8000,
    "lait": 6000,
    "pain": 3000,
    "menage": 5000,
}

BIG = {
    D("2025-08-10"): "Livraison exceptionnelle grossiste (lot en promotion)",
    D("2026-11-08"): "Livraison exceptionnelle grossiste (lot en promotion)",
}

ar = 0.0

for d in dates:
    events = events_of(d)

    if d in CLOSED:
        continue

    ar = .45 * ar + rng.normal(0, .075)

    weekday_factor = DOW[d.dayofweek]

    if "ramadan" in events:
        weekday_factor = .5 * weekday_factor + .5

    factor = weekday_factor * np.exp(ar)
    factor *= 1 + .06 * (d - dates[0]).days / 730

    factor *= event_factor(
        events,
        year_noise[(d.year, e)]
        if len(events) == 1 and (e := next(iter(events))) in EFFECT
        and EFFECT[e] > .8
        else 1.0
    )

    if d.day >= 22 or d.day <= 4:
        factor *= month_pay[(d.year, d.month)]
    elif 12 <= d.day <= 19:
        factor *= .94

    if D("2026-04-20") <= d <= D("2026-05-20"):
        factor *= .86

    if d in BAD:
        factor *= rng.uniform(.38, .65)
    if d in GOOD:
        factor *= rng.uniform(1.28, 1.5)

    weights = mix(d, events)

    for _ in range(max(5, int(rng.poisson(132 * factor)))):
        label, amount, costs = basket(d, events, weights)

        if rng.random() < (.025 if d.year == 2025 else .04):
            label += " (paiement électronique)"

        add(d, "income", amount, label, "ventes")

        for supplier, cost in costs.items():
            due[supplier] += cost

    # Approvisionnement avant les événements.
    upcoming = set()
    for offset in range(2, 10):
        upcoming |= events_of(d + offset * day)

    ahead = bool(
        upcoming & {"avant_ramadan", "avant_aid_fitr", "avant_aid_adha"}
    )

    for supplier, (label, supplier_days, threshold) in SUPPLIERS.items():
        extra = (
            supplier == "boissons"
            and d.month in (7, 8)
            and d.dayofweek == 3
        )

        if d.dayofweek in supplier_days or extra:
            if due[supplier] >= threshold:
                pre_factor = (
                    1.22
                    if ahead and supplier in ("gros", "boissons", "lait")
                    else 1.0
                )

                paid = int(
                    round(
                        due[supplier] * rng.uniform(.90, 1.09) * pre_factor,
                        -1
                    )
                )

                add(d, "expense", paid, label, "fournisseur")
                due[supplier] -= paid

                if supplier == "gros" and rng.random() < .8:
                    add(
                        d, "expense",
                        int(rng.choice([600, 800, 1000, 1200])),
                        "Livraison grossiste", "transport"
                    )

    if d in BIG:
        amount = int(rng.integers(1100, 1400)) * 100
        add(d, "expense", amount, BIG[d], "fournisseur")
        due["gros"] -= amount

    # Charges fixes : elles peuvent tomber un vendredi.
    for amount, label, category in fixed.get(d, []):
        add(d, "expense", amount, label, category)

    # Dépenses variables : le vendredi est désormais autorisé.
    if rng.random() < .16:
        add(
            d, "expense",
            int(rng.integers(3, 15)) * 100,
            "Transport de marchandises (appoint)", "transport"
        )

    if rng.random() < .17:
        label, low, high = [
            ("Sachets et emballages", 800, 2600),
            ("Produits d'entretien du magasin", 300, 900),
            ("Fournitures de caisse", 200, 700),
            ("Petite réparation", 500, 2500)
        ][rng.integers(4)]

        add(
            d, "expense",
            int(round(rng.uniform(low, high), -1)),
            label, "autres"
        )

    # Prélèvement hebdomadaire le jeudi dans cette simulation.
    if d.dayofweek == 3:
        low, high = (105, 140) if d.year == 2025 else (125, 160)
        add(
            d, "expense",
            int(rng.integers(low, high)) * 100,
            "Prélèvement personnel du gérant", "prelevement"
        )

# Prélèvements exceptionnels avant les Aïds.
for year in (2025, 2026):
    fitr = RAMADAN[year][1]
    for when, amount, label in [
        (
            fitr - 5 * day,
            int(rng.integers(150, 220)) * 100,
            "Prélèvement exceptionnel du gérant - Aïd el-Fitr"
        ),
        (
            ADHA[year] - 6 * day,
            int(rng.integers(550, 700)) * 100,
            "Prélèvement exceptionnel du gérant - mouton de l'Aïd"
        ),
    ]:
        add(
            next_open(when), "expense", amount, label, "prelevement"
        )

# ============================================================
# 6. EXPORT DES TRANSACTIONS ET DU QUOTIDIEN
# ============================================================

T = pd.DataFrame(
    tx,
    columns=["date", "type", "amount", "label", "category"]
).sort_values("date", kind="stable")

T.to_csv(
    os.path.join(OUT, "historique_transactions.csv"),
    index=False,
    encoding="utf-8-sig"
)

g = (
    T.groupby(["date", "type"])["amount"]
    .agg(["sum", "count"])
    .unstack(fill_value=0)
    .reindex(date_strings, fill_value=0)
    .fillna(0)
)

Q = pd.DataFrame({
    "date": date_strings,
    "total_income": g[("sum", "income")].values.astype(int),
    "total_expense": g[("sum", "expense")].values.astype(int),
    "income_count": g[("count", "income")].values.astype(int),
    "expense_count": g[("count", "expense")].values.astype(int),
})

Q["net_cashflow"] = Q.total_income - Q.total_expense

Q.to_csv(
    os.path.join(OUT, "historique_quotidien.csv"),
    index=False,
    encoding="utf-8-sig"
)

# ============================================================
# 7. EXPORT DU CALENDRIER MULTI-ÉVÉNEMENTS
# ============================================================

calendar_rows = []

for date, events in sorted(CAL.items()):
    for event in sorted(events):
        status = "estimée" if date.year == 2027 else "simulation"
        calendar_rows.append((date.strftime("%Y-%m-%d"), event, status))

CAL_DF = pd.DataFrame(
    calendar_rows,
    columns=["date", "evenement", "statut"]
)

CAL_DF.to_csv(
    os.path.join(OUT, "calendrier_evenements.csv"),
    index=False,
    encoding="utf-8-sig"
)

# ============================================================
# 8. ÉVÉNEMENTS FUTURS 2027
# ============================================================

future_events = []

for month, month_name in [
    (1, "janvier"), (2, "février"), (3, "mars")
]:
    future_events.extend([
        (
            f"2027-{month:02d}-03", "expense", 35000,
            f"Loyer du local - {month_name} 2027"
        ),
        (
            f"2027-{month:02d}-12", "expense", 2600,
            "Abonnement téléphone et internet"
        ),
        (
            f"2027-{month:02d}-27", "expense", 30000,
            f"Salaire employé - {month_name} 2027"
        ),
        (
            f"2027-{month:02d}-28", "expense", 10500,
            f"Cotisations sociales - {month_name} 2027"
        ),
    ])

future_events.extend([
    ("2027-01-17", "expense", 20200, "Facture Sonelgaz T1 2027 (estimation)"),
    ("2027-01-21", "expense", 1700, "Facture d'eau T1 2027 (estimation)"),
    ("2027-01-10", "income", 65000, "Règlement client attendu - association de quartier"),
    ("2027-01-13", "expense", 24000, "Événement exceptionnel - réparation vitrine réfrigérée"),
    ("2027-01-31", "expense", 120000, "Achat fournisseur exceptionnel - stock avant Ramadan"),
    ("2027-02-03", "expense", 45000, "Achat fournisseur exceptionnel - complément Ramadan"),
    ("2027-02-24", "income", 30000, "Commande exceptionnelle - couffins de solidarité"),
    ("2027-03-03", "expense", 40000, "Achat fournisseur exceptionnel - stock avant Aïd el-Fitr"),
])

F = pd.DataFrame(
    future_events,
    columns=["date", "type", "amount", "label"]
).sort_values("date", kind="stable").reset_index(drop=True)

# Les dates sont conservées telles quelles : le vendredi n'est pas
# automatiquement déplacé.
F["delayed"] = False

F.to_csv(
    os.path.join(OUT, "evenements_futurs.csv"),
    index=False,
    encoding="utf-8-sig"
)

R = F.copy()
payment_index = R.index[
    R.label.str.startswith("Règlement client")
][0]

R.loc[payment_index, "date"] = (
    D(R.loc[payment_index, "date"]) + 7 * day
).strftime("%Y-%m-%d")

R.loc[payment_index, "delayed"] = True

R.sort_values("date", kind="stable").to_csv(
    os.path.join(OUT, "evenements_futurs_retard.csv"),
    index=False,
    encoding="utf-8-sig"
)

# ============================================================
# 9. VÉRIFICATIONS AUTOMATIQUES
# ============================================================

T_check = pd.read_csv(
    os.path.join(OUT, "historique_transactions.csv")
)
Q_check = pd.read_csv(
    os.path.join(OUT, "historique_quotidien.csv")
)

assert len(Q_check) == 730
assert Q_check.date.is_unique
assert list(Q_check.date) == list(date_strings)

assert T_check.date.isin(date_strings).all()
assert (T_check.amount > 0).all()
assert not T_check.isna().any().any()
assert set(T_check.type.unique()) <= {"income", "expense"}

assert (
    Q_check[["total_income", "total_expense",
             "income_count", "expense_count"]] >= 0
).all().all()

for transaction_type in ("income", "expense"):
    subset = T_check[T_check.type == transaction_type]
    grouped = subset.groupby("date").amount

    assert (
        grouped.sum().reindex(date_strings, fill_value=0).values
        == Q_check[f"total_{transaction_type}"].values
    ).all()

    assert (
        grouped.count().reindex(date_strings, fill_value=0).values
        == Q_check[f"{transaction_type}_count"].values
    ).all()

assert (
    Q_check.net_cashflow
    == Q_check.total_income - Q_check.total_expense
).all()

# Les charges mensuelles restent présentes 24 fois.
for category in ("loyer", "salaire", "cotisations", "abonnement"):
    subset = T_check[T_check.category == category]
    assert len(subset) == 24, (category, len(subset))

# Les dépenses du vendredi sont autorisées.
T_check["date"] = pd.to_datetime(T_check.date)
friday_expenses = T_check[
    (T_check.date.dt.dayofweek == 4)
    & (T_check.type == "expense")
]

# Vérification des événements multiples.
assert CAL[D("2025-03-25")] >= {"ramadan"}
assert isinstance(CAL[D("2025-01-11")], set)

# Vérification du scénario de retard.
F_check = pd.read_csv(
    os.path.join(OUT, "evenements_futurs.csv")
)
R_check = pd.read_csv(
    os.path.join(OUT, "evenements_futurs_retard.csv")
)

assert (F_check.date >= "2027-01-01").all()
assert F_check.amount.sum() == R_check.amount.sum()
assert R_check.delayed.sum() == 1

normal_payment = F_check[
    F_check.label.str.startswith("Règlement client")
].iloc[0]

delayed_payment = R_check[R_check.delayed].iloc[0]

assert (
    D(delayed_payment.date) - D(normal_payment.date)
).days == 7

assert normal_payment.amount == delayed_payment.amount
assert normal_payment.label == delayed_payment.label

# Les autres événements ne doivent pas changer.
def other_events(frame):
    return (
        frame[~frame.label.str.startswith("Règlement client")]
        [["date", "type", "amount", "label"]]
        .reset_index(drop=True)
    )

assert other_events(F_check).equals(other_events(R_check))

# Vérification des premières journées d'Aïd fermées.
for year in (2025, 2026):
    fitr = RAMADAN[year][1]
    assert Q_check.set_index("date").loc[
        fitr.strftime("%Y-%m-%d"), "income_count"
    ] == 0

    adha = ADHA[year]
    assert Q_check.set_index("date").loc[
        adha.strftime("%Y-%m-%d"), "income_count"
    ] == 0

print("=" * 55)
print("GÉNÉRATION TERMINÉE")
print("=" * 55)
print(f"Transactions : {len(T_check):,}")
print(f"Jours : {len(Q_check)}")
print(f"Dépenses du vendredi : {len(friday_expenses)}")
print(f"Jours avec plusieurs événements : {sum(len(v) > 1 for v in CAL.values())}")
print("Vérifications : OK")
print("Fichiers CSV générés dans :", OUT)
