
import hashlib
import json
from pathlib import Path

import pandas as pd

from app.database.neo4j_connection import Neo4jConnection


# Project paths
BASE_DIR = Path(__file__).resolve().parents[2]
DATA_DIR = BASE_DIR / "data" / "raw"

COMPANIES_FILE = DATA_DIR / "sectivia-companies.csv"
RELATIONS_FILE = DATA_DIR / "sectivia-relations.csv"


def clean_value(value):
    """Convert pandas missing values and NumPy scalars."""
    if pd.isna(value):
        return None

    if hasattr(value, "item"):
        return value.item()

    return value


def load_csv(file_path):
    df = pd.read_csv(file_path, dtype=str)

    records = df.to_dict(orient="records")

    return [
        {key: clean_value(value) for key, value in row.items()}
        for row in records
    ]


def create_constraint(session):
    query = """
    CREATE CONSTRAINT company_id_unique IF NOT EXISTS
    FOR (c:Company)
    REQUIRE c.id IS UNIQUE
    """

    session.run(query)


def import_companies(session, companies):
    query = """
    UNWIND $rows AS row
    MERGE (c:Company {id: row.id})
    SET c += row
    """

    for start in range(0, len(companies), 500):
        batch = companies[start:start + 500]
        session.run(query, rows=batch)

    print(f"Imported {len(companies)} companies.")


def import_relationships(session, relations):
    query = """
    UNWIND $rows AS row

    MATCH (s:Company {id: row.supplier_id})
    MATCH (c:Company {id: row.customer_id})

    MERGE (s)-[r:SUPPLIES {relation_id: row.relation_id}]->(c)
    SET r += row.properties
    """

    for start in range(0, len(relations), 500):
        batch = relations[start:start + 500]
        session.run(query, rows=batch)

    print(f"Imported {len(relations)} relationships.")


def prepare_relationships(relations):
    prepared = []

    for row in relations:
        identity = [
            row["supplier_id"],
            row["customer_id"],
            row["what"],
            row["source"],
            row["url"]
        ]

        relation_id = hashlib.sha256(
            json.dumps(identity, ensure_ascii=False).encode("utf-8")
        ).hexdigest()

        prepared.append({
            "supplier_id": row["supplier_id"],
            "customer_id": row["customer_id"],
            "relation_id": relation_id,
            "properties": row
        })

    return prepared


def verify_graph(session):
    company_count = session.run(
        "MATCH (c:Company) RETURN count(c) AS total"
    ).single()["total"]

    relation_count = session.run(
        "MATCH ()-[r:SUPPLIES]->() RETURN count(r) AS total"
    ).single()["total"]

    print("\n========== GRAPH VERIFICATION ==========")
    print("Total companies:", company_count)
    print("Total relationships:", relation_count)
    print("========================================")


def main():
    print("Reading CSV files...")

    companies = load_csv(COMPANIES_FILE)
    relations = load_csv(RELATIONS_FILE)

    relations = prepare_relationships(relations)

    print("Connecting to Neo4j...")

    db = Neo4jConnection()

    try:
        with db.driver.session() as session:
            create_constraint(session)

            import_companies(session, companies)
            import_relationships(session, relations)

            verify_graph(session)

    finally:
        db.close()


if __name__ == "__main__":
    main()
