
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.routes.disruptions import router as disruptions_router
from app.api.routes.network import router as network_router
from app.api.routes.companies import router as companies_router

app = FastAPI(
    title="AtmoGraph API",
    description="Supply Chain Ripple Effect Analysis Platform",
    version="1.0.0"
)

# Allow frontend development server to communicate with backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API routes
app.include_router(companies_router, prefix="/api/v1")
app.include_router(disruptions_router, prefix="/api/v1")
app.include_router(network_router, prefix="/api/v1")


@app.get("/")
def home():
    return {
        "message": "Welcome to AtmoGraph API",
        "status": "running"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy"
    }
