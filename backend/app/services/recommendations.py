
from collections import defaultdict
import re
import unicodedata


def normalize_label(label):
    """Normalise les libellés pour regrouper les variantes simples."""

    label = (label or "").strip().lower()

    label = unicodedata.normalize("NFKD", label)
    label = "".join(
        char for char in label
        if not unicodedata.combining(char)
    )

    label = re.sub(r"[^\w\s]", " ", label)
    words = label.split()

    # Uniformiser les pluriels simples
    normalized_words = [
        word[:-1] if len(word) > 3 and word.endswith("s") else word
        for word in words
    ]

    return " ".join(normalized_words)


def analyze_sales(transactions):
    """Analyse le chiffre d'affaires et les performances commerciales."""

    product_sales = defaultdict(float)
    monthly_sales = defaultdict(float)
    dates = []

    for transaction in transactions:
        transaction_date = transaction.date
        dates.append(transaction_date)

        amount = float(transaction.amount)

        if transaction.type == "income":
            monthly_sales[
                (transaction_date.year, transaction_date.month)
            ] += amount

            if transaction.category == "vente":
                label = normalize_label(transaction.label)

                if label in ("vente", "autre", "divers", ""):
                    continue

                product_sales[label] += amount

    if not dates:
        return []

    recommendations = []

    first_date = min(dates)
    last_date = max(dates)

    months_covered = (
        (last_date.year - first_date.year) * 12
        + last_date.month - first_date.month + 1
    )

    # 1. Meilleurs produits par chiffre d'affaires
    for product, total in sorted(
        product_sales.items(),
        key=lambda item: item[1],
        reverse=True
    )[:3]:
        recommendations.append({
            "type": "top_product",
            "product": product,
            "revenue": round(total, 2),
            "message": (
                f"{product} a généré {total:.2f} DA "
                "de chiffre d'affaires sur la période."
            )
        })

    # 2. Meilleur mois
    monthly_totals = defaultdict(float)

    for (year, month), total in monthly_sales.items():
        monthly_totals[month] += total

    if monthly_totals:
        best_month = max(monthly_totals, key=monthly_totals.get)

        recommendations.append({
            "type": "best_month",
            "month": best_month,
            "revenue": round(monthly_totals[best_month], 2),
            "message": (
                f"Le mois {best_month} présente le chiffre "
                "d'affaires cumulé le plus élevé dans l'historique."
            )
        })

    # 3. Évolution entre les deux derniers mois disponibles
    available_months = sorted(monthly_sales.keys())

    if len(available_months) >= 2:
        previous = monthly_sales[available_months[-2]]
        current = monthly_sales[available_months[-1]]

        if previous > 0:
            evolution = ((current - previous) / previous) * 100

            recommendations.append({
                "type": "revenue_evolution",
                "evolution_percent": round(evolution, 2),
                "message": (
                    f"Le chiffre d'affaires a évolué de "
                    f"{evolution:.1f}% entre les deux derniers mois "
                    "disponibles."
                )
            })

    # 4. Analyse saisonnière
    if months_covered >= 24:
        current_year = last_date.year
        current_month = last_date.month

        current_revenue = monthly_sales.get(
            (current_year, current_month), 0
        )
        previous_revenue = monthly_sales.get(
            (current_year - 1, current_month), 0
        )

        if previous_revenue > 0:
            evolution = (
                (current_revenue - previous_revenue)
                / previous_revenue
            ) * 100

            recommendations.append({
                "type": "seasonal_comparison",
                "month": current_month,
                "evolution_percent": round(evolution, 2),
                "message": (
                    f"Pour le mois {current_month}, le chiffre "
                    f"d'affaires a évolué de {evolution:.1f}% "
                    "par rapport à l'année précédente."
                )
            })

    else:
        recommendations.append({
            "type": "insufficient_seasonal_data",
            "months_available": months_covered,
            "message": (
                "L'historique est encore insuffisant pour "
                "confirmer des tendances saisonnières."
            )
        })

    return recommendations
