
from fastapi import APIRouter, HTTPException, Query

from app.api.services.graph_service import GraphService

router = APIRouter(prefix="/disruptions", tags=["Disruptions"])


@router.get("/impact")
def analyze_impact(
    company: str = Query(..., description="Disrupted company name"),
    depth: int = Query(2, ge=1, le=3)
):
    db = GraphService()

    try:
        query = """
MATCH (source:Company)
WHERE toLower(source.name) = toLower($company)

MATCH path =
    (source)-[:SUPPLIES*1..3]->(affected:Company)

WHERE length(path) <= $depth
  AND affected.id <> source.id

WITH affected, min(length(path)) AS hops

RETURN
    affected.id AS id,
    affected.name AS name,
    affected.country AS country,
    affected.sector AS sector,
    hops

ORDER BY hops ASC, name ASC
"""

        with db.db.driver.session() as session:
            result = session.run(
                query,
                company=company,
                depth=depth
            )

            affected = [record.data() for record in result]

            if not affected:
                raise HTTPException(
                    status_code=404,
                    detail="Company not found or no downstream connections found"
                )

            return {
                "disrupted_company": company,
                "impact_depth": depth,
                "total_affected_companies": len(affected),
                "affected_companies": affected
            }

    finally:
        db.close()

@router.get("/events")
def get_disruption_events(limit: int = 50):

    db = GraphService()

    try:

        if not 1 <= limit <= 200:
            raise HTTPException(
                status_code=400,
                detail="Limit must be between 1 and 200"
            )

        return db.get_disruption_events(limit)

    finally:
        db.close()
