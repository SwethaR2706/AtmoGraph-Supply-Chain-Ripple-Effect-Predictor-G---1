
from fastapi import APIRouter, HTTPException

from app.api.services.graph_service import GraphService

router = APIRouter(prefix="/companies", tags=["Companies"])


@router.get("/")
def get_companies(limit: int = 100):
    db = GraphService()

    try:
        if not 1 <= limit <= 500:
            raise HTTPException(
                status_code=400,
                detail="Limit must be between 1 and 500"
            )

        return db.get_companies(limit)

    finally:
        db.close()


@router.get("/search")
def search_company(name: str):
    if not name.strip():
        raise HTTPException(
            status_code=400,
            detail="Company name cannot be empty"
        )

    db = GraphService()

    try:
        return db.search_company(name)

    finally:
        db.close()
