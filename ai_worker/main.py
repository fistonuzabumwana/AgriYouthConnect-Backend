import time
import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import ALLOWED_ORIGINS, PORT
from routers.predict import router as predict_router

# Track system startup time for healthcheck uptime metrics
START_TIME = time.time()

app = FastAPI(
    title="AgriYouthConnectAI Worker Service",
    description="Mathematical & rule-based predictive crop recommendations microservice",
    version="1.0.0"
)

# Bind CORS rules strictly to allow the Node.js Master gateway
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register Prediction routes under api/v1 prefix
app.include_router(predict_router, prefix="/api/v1/predict", tags=["prediction"])

@app.get("/health", tags=["system"])
def health_check():
    """
    Health check route to monitor worker performance and uptime metrics
    """
    uptime = time.time() - START_TIME
    return {
        "status": "healthy",
        "service": "agriyouthconnect-ai-worker",
        "uptime_seconds": round(uptime, 2)
    }

if __name__ == "__main__":
    uvicorn.run("main:app", host="127.0.0.1", port=PORT, reload=True)
