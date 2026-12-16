
# Validation chronologique des intervalles P10-P90

import os
import numpy as np
import pandas as pd
from statsmodels.tsa.holtwinters import ExponentialSmoothing

TRAIN_DAYS = 365
HORIZONS = [7, 30]
INITIAL_BALANCE = 90_000
np.random.seed(42)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
os.chdir(BASE_DIR)

df = pd.read_csv("historique_quotidien.csv")
net = (df["total_income"] - df["total_expense"]).reset_index(drop=True)
N = len(net)

origins = list(range(TRAIN_DAYS, N - max(HORIZONS) + 1, 7))
split = int(len(origins) * 0.70)

calibration_origins = origins[:split]
test_origins = origins[split:]

errors = {h: [[] for _ in range(h)] for h in HORIZONS}
test_results = {h: [] for h in HORIZONS}

for t in origins:
    history = net.iloc[:t]

    model = ExponentialSmoothing(
        history,
        trend=None,
        seasonal="add",
        seasonal_periods=7,
        initialization_method="estimated"
    )
    fitted = model.fit(optimized=True)

    opening = INITIAL_BALANCE + history.sum()

    for h in HORIZONS:
        forecast = fitted.forecast(h).to_numpy()
        actual = net.iloc[t:t+h].to_numpy()

        pred_balance = opening + np.cumsum(forecast)
        real_balance = opening + np.cumsum(actual)

        if t in calibration_origins:
            for day in range(h):
                errors[h][day].append(
                    real_balance[day] - pred_balance[day]
                )

        elif t in test_origins:
            test_results[h].append((pred_balance, real_balance))

rows = []

for h in HORIZONS:
    coverages = []

    for pred, real in test_results[h]:
        lower = []
        upper = []

        for day in range(h):
            e = np.array(errors[h][day])
            lower.append(pred[day] + np.quantile(e, 0.10))
            upper.append(pred[day] + np.quantile(e, 0.90))

        lower = np.array(lower)
        upper = np.array(upper)

        coverages.extend((real >= lower) & (real <= upper))

    rows.append({
        "horizon": h,
        "origines_test": len(test_results[h]),
        "couverture_reelle_pct": round(np.mean(coverages) * 100, 2),
        "couverture_cible_pct": 80
    })

result = pd.DataFrame(rows)
result.to_csv("validation_incertitude.csv", index=False)

print(result.to_string(index=False))
print("\nFichier créé : validation_incertitude.csv")
