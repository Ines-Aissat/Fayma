# Optimisations de performance Fayma

Modifications incluses :
- Compression gzip des réponses HTTP JSON volumineuses (FastAPI GZipMiddleware).
- Chargement concurrent des paramètres, transactions et événements dans GET /api/data au lieu de trois chargements séquentiels.
- Écriture du cache localStorage différée de 500 ms pour éviter de sérialiser tout l'historique à chaque frappe ou modification rapprochée.

Le contrat des API et le design du frontend ne sont pas modifiés.

À noter : les transactions sont toujours chargées intégralement par GET /api/data. Une pagination serveur nécessitera une évolution coordonnée du frontend et du calcul de prévision, afin de ne pas tronquer l'historique utilisé par les prévisions.
