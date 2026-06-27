import os

# Port configuration
PORT = int(os.getenv("PORT", 8000))

# Allowed CORS Origins - restricted strictly to the Node.js API Gateway host
ALLOWED_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost",
    "http://127.0.0.1",
]
