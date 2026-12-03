
from fastapi import APIRouter, HTTPException, Query

from app.api.services.graph_service import GraphService

router = APIRouter(prefix="/network", tags=["Network"])


@router.get("/{company_name}")
def get_company_network(
    company_name: str,
    depth: int = Query(1, ge=1, le=3)
):
    db = GraphService()

    try:
        query = """
        MATCH (source:Company)
        WHERE toLower(source.name) = toLower($company_name)

        MATCH path =
            (source)-[:SUPPLIES*1..3]-(connected:Company)

        WHERE length(path) <= $depth

        WITH source, collect(DISTINCT connected) AS connected_companies

        WITH [source] + connected_companies AS companies

        UNWIND companies AS company

        WITH collect(DISTINCT company) AS nodes

        UNWIND nodes AS node

        OPTIONAL MATCH (node)-[r:SUPPLIES]-(neighbor:Company)

        WHERE neighbor IN nodes

        RETURN
            nodes,
            collect(DISTINCT {
                source: startNode(r).id,
                target: endNode(r).id,
                relationship: type(r),
                description: r.what
            }) AS edges
        """

        with db.db.driver.session() as session:
            result = session.run(
                query,
                company_name=company_name,
                depth=depth
            ).single()

            if not result:
                raise HTTPException(
                    status_code=404,
                    detail="Company not found"
                )

            nodes = [
                {
                    "id": node["id"],
                    "name": node["name"],
                    "country": node.get("country"),
                    "sector": node.get("sector")
                }
                for node in result["nodes"]
            ]

            edges = [
                edge for edge in result["edges"]
                if edge["source"] is not None
            ]

            return {
                "selected_company": company_name,
                "depth": depth,
                "total_nodes": len(nodes),
                "total_edges": len(edges),
                "nodes": nodes,
                "edges": edges
            }

    finally:
        db.close()
