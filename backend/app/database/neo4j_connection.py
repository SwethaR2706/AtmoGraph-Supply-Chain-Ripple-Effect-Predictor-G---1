
import os
from pathlib import Path

from dotenv import load_dotenv
from neo4j import GraphDatabase

# Load environment variables from backend/.env
BASE_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BASE_DIR / ".env")

URI = os.getenv("NEO4J_URI")
USERNAME = os.getenv("NEO4J_USERNAME")
PASSWORD = os.getenv("NEO4J_PASSWORD")


class Neo4jConnection:

    def __init__(self):
        if not all([URI, USERNAME, PASSWORD]):
            raise ValueError("Neo4j credentials missing in .env")

        self.driver = GraphDatabase.driver(
            URI,
            auth=(USERNAME, PASSWORD)
        )

    def verify_connection(self):
        self.driver.verify_connectivity()
        print("Successfully connected to Neo4j!")

    def close(self):
        self.driver.close()


if __name__ == "__main__":
    db = Neo4jConnection()

    try:
        db.verify_connection()
    finally:
        db.close()
