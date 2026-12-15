
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes.forecast import router as forecast_router
from app.routes.chatbot import router as chatbot_router

app = FastAPI(
    title="Fayma API",
    description="API de prévision de trésorerie pour les commerçants.",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # À restreindre à l'adresse du frontend ensuite
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(
    forecast_router,
    prefix="/api",
    tags=["Forecast"]
)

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
