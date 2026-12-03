
from app.database.neo4j_connection import Neo4jConnection


class GraphService:

    def __init__(self):
        self.db = Neo4jConnection()

    def get_companies(self, limit=100):
        query = """
        MATCH (c:Company)
        RETURN c {
            .id,
            .name,
            .ticker,
            .country,
            .sector,
            .segment
        } AS company
        LIMIT $limit
        """

        with self.db.driver.session() as session:
            result = session.run(query, limit=limit)
            return [record["company"] for record in result]

    def search_company(self, name):
        query = """
        MATCH (c:Company)
        WHERE toLower(c.name) CONTAINS toLower($name)
        RETURN c {
            .id,
            .name,
            .ticker,
            .country,
            .sector,
            .segment
        } AS company
        LIMIT 20
        """

        with self.db.driver.session() as session:
            result = session.run(query, name=name)
            return [record["company"] for record in result]

    def get_disruption_events(self, limit=50):

        query = """
        MATCH (c:Company)-[r:MENTIONS]->(e:DisruptionEvent)

        RETURN
            e.id AS event_id,
            e.title AS title,
            e.source AS source,
            e.url AS url,
            e.published_at AS published_at,
            e.categories AS categories,
            e.matched_keywords AS matched_keywords,
            e.review_status AS review_status,
            r.association_status AS association_status,
            c {
                .id,
                .name,
                .ticker,
                .country,
                .sector
            } AS company

        ORDER BY e.published_at DESC
        LIMIT $limit
        """

        with self.db.driver.session() as session:

            result = session.run(query, limit=limit)

            return [
                record.data()
                for record in result
            ]

    def close(self):
        self.db.close()
