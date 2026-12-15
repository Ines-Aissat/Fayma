
from datetime import date
from typing import Literal
from pydantic import BaseModel, Field, model_validator, field_validator
from pydantic import BaseModel, Field, model_validator


Category = Literal[
    "vente",
    "fournisseur",
    "loyer",
    "salaires",
    "charges",
    "credit_client",
    "impots_taxes",
    "autre"
]


def normalize_category(value):
    aliases = {
        "ventes": "vente",
        "fournisseurs": "fournisseur",
        "transport": "charges",
        "autres": "autre",
        "prelevement": "autre"
    }
    return aliases.get(value.strip().lower(), value.strip().lower())


class Transaction(BaseModel):
    date: date
    type: Literal["income", "expense"]
    amount: float = Field(gt=0)
    category: Category
    label: str
    @field_validator("category", mode="before")
    @classmethod
    def normalize_category_field(cls, value):
        return normalize_category(value)


class PlannedEvent(BaseModel):
    date: date
    type: Literal["income", "expense"]
    amount: float = Field(gt=0)
    category: Category
    label: str
    @field_validator("category", mode="before")
    @classmethod
    def normalize_category_field(cls, value):
        return normalize_category(value)

    recurrence: Literal[
        "none",
        "weekly",
        "monthly",
        "quarterly",
        "yearly"
    ] = "none"

    end_date: date | None = None
    delay_days: int = Field(default=0, ge=0)

    @model_validator(mode="after")
    def validate_recurrence(self):
        if self.end_date is not None:
            if self.end_date < self.date:
                raise ValueError(
                    "La date de fin doit être postérieure ou égale à la date de début."
                )

        if self.recurrence == "none" and self.end_date is not None:
            raise ValueError(
                "Une date de fin n'est utile que pour un événement récurrent."
            )

        return self


class ForecastRequest(BaseModel):
    initial_balance: float
    min_threshold: float
    horizon_days: Literal[7, 30] = 30
    transactions: list[Transaction]
    planned_events: list[PlannedEvent] = Field(default_factory=list)

    @model_validator(mode="after")
    def validate_dates(self):
        if not self.transactions:
            raise ValueError(
                "Au moins une transaction historique est nécessaire."
            )

        dates = [transaction.date for transaction in self.transactions]

        if dates != sorted(dates):
            raise ValueError(
                "Les transactions doivent être triées par date."
            )

        return self


class DailyForecast(BaseModel):
    date: date
    predicted_income: float
    predicted_expense: float
    predicted_net: float
    planned_events_net: float
    predicted_balance: float
    balance_p10: float
    balance_p90: float


class ForecastResponse(BaseModel):
    horizon_days: int
    model_used: str
    initial_balance: float
    min_threshold: float
    final_balance: float
    minimum_balance: float
    alert_type: Literal["none", "predictive", "immediate"]
    alerts: list[dict]
    daily_forecasts: list[DailyForecast]
