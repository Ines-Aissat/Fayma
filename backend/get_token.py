
import os
import httpx
from pathlib import Path
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent / ".env")

url = os.getenv("SUPABASE_URL")
key = os.getenv("SUPABASE_PUBLISHABLE_KEY")

email = input("Email : ")
password = input("Mot de passe : ")

response = httpx.post(
    f"{url}/auth/v1/token?grant_type=password",
    headers={"apikey": key},
    json={"email": email, "password": password}
)

if response.status_code == 200:
    print("\nTOKEN :")
    print(response.json()["access_token"])
else:
    print("Erreur :", response.status_code, response.text)
