
import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from app import auth  # noqa: F401  (loads .env)
from app.routes.forecast import router as forecast_router
from app.routes.chatbot import router as chatbot_router
from app.routes.auth_routes import router as auth_router
from app.routes.data import router as data_router

app = FastAPI(
    title="Fayma API",
    description="API de prévision de trésorerie pour les commerçants.",
    version="1.0.0"
)

# Compress large JSON responses (notably the transaction history).
app.add_middleware(GZipMiddleware, minimum_size=1000)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",") if o.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(
    forecast_router,
    prefix="/api",
    tags=["Forecast"]
)

app.include_router(auth_router, prefix="/api", tags=["Auth"])
app.include_router(data_router, prefix="/api", tags=["Data"])

app.include_router(
    chatbot_router,
    prefix="/api",
    tags=["Chatbot"]
)

@app.get("/")
def home():
    return {
        "message": "Bienvenue sur Fayma API",
        "status": "running"
    }
