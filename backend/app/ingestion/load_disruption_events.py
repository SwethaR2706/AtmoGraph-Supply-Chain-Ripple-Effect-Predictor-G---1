import json
import hashlib
from pathlib import Path

from app.database.neo4j_connection import Neo4jConnection


# =====================================================
# 1. FILE PATH
# =====================================================

BASE_DIR = Path(__file__).resolve().parents[2]

NEWS_FILE = (
    BASE_DIR / "data" / "processed" / "news_articles_nlp.json"
)


# =====================================================
# 2. MANUAL REVIEW RULES
# =====================================================

# Ambiguous company matches identified during validation.
EXCLUDED_COMPANIES = {"snow"}


def classify_association(company_id, title):

    title = title.lower()

    if company_id in EXCLUDED_COMPANIES:
        return "ambiguous_entity"

    if company_id == "intc":

        if (
            "solving the global semiconductor shortage" in title
            or "expects chip shortage" in title
        ):
            return "industry_context"

    return "inferred_company_disruption"


# =====================================================
# 3. GENERATE UNIQUE EVENT ID
# =====================================================

def generate_event_id(article):

    identifier = (
        article.get("url")
        or article.get("title")
        or ""
    )

    return hashlib.sha256(
        identifier.encode("utf-8")
    ).hexdigest()


# =====================================================
# 4. PREPARE EVENT RECORDS
# =====================================================

def prepare_records(articles):

    records = []

    statistics = {
        "insufficient_evidence": 0,
        "weak_candidate": 0,
        "ambiguous_entity": 0,
        "industry_context": 0,
        "inferred_company_disruption": 0
    }

    for article in articles:

        nlp = article.get("nlp", {})

        relevance = nlp.get("relevance_status")

        if relevance != "candidate_needs_review":

            if relevance == "weak_candidate":
                statistics["weak_candidate"] += 1
            else:
                statistics["insufficient_evidence"] += 1

            continue

        companies = nlp.get("matched_companies", [])
        disruptions = nlp.get("disruptions", [])

        categories = [
            disruption["category"]
            for disruption in disruptions
        ]

        keywords = sorted({
            keyword
            for disruption in disruptions
            for keyword in disruption["matched_keywords"]
        })

        for company in companies:

            company_id = company["company_id"]

            association = classify_association(
                company_id,
                article["title"]
            )

            statistics[association] += 1

            if association == "ambiguous_entity":
                continue

            records.append({

                "event_id": generate_event_id(article),

                "company_id": company_id,

                "title": article.get("title"),

                "source": article.get("source"),

                "url": article.get("url"),

                "published_at": article.get("published_at"),

                "categories": categories,

                "matched_keywords": keywords,

                "locations": nlp.get("locations", []),

                "organizations": nlp.get("organizations", []),

                "evidence_text": nlp.get("evidence_text"),

                "analysis_text_source": nlp.get(
                    "analysis_text_source"
                ),

                "relevance_status": relevance,

                "association_status": association,

                "review_status": "needs_manual_verification"

            })

    return records, statistics


# =====================================================
# 5. INSERT INTO NEO4J
# =====================================================

def load_events(db, records):

    query = """
    UNWIND $records AS record

    MATCH (c:Company {id: record.company_id})

    MERGE (e:DisruptionEvent {id: record.event_id})

    SET
        e.title = record.title,
        e.source = record.source,
        e.url = record.url,
        e.published_at = record.published_at,
        e.categories = record.categories,
        e.matched_keywords = record.matched_keywords,
        e.locations = record.locations,
        e.organizations = record.organizations,
        e.evidence_text = record.evidence_text,
        e.analysis_text_source = record.analysis_text_source,
        e.evidence_type = 'news_headline_and_summary',
        e.relevance_status = record.relevance_status,
        e.review_status = record.review_status

    MERGE (c)-[r:MENTIONS]->(e)

    SET
        r.association_status = record.association_status,
        r.extraction_method = 'exact_company_alias_match'

    RETURN count(r) AS relationships_processed
    """

    with db.driver.session() as session:

        result = session.run(
            query,
            records=records
        )

        return result.single()["relationships_processed"]


# =====================================================
# 6. MAIN PIPELINE
# =====================================================

def main():

    print("Loading processed news articles...")

    with open(NEWS_FILE, "r", encoding="utf-8") as file:
        articles = json.load(file)

    records, statistics = prepare_records(articles)

    db = Neo4jConnection()

    try:

        with db.driver.session() as session:

            session.run("""
                CREATE CONSTRAINT disruption_event_id
                IF NOT EXISTS
                FOR (e:DisruptionEvent)
                REQUIRE e.id IS UNIQUE
            """).consume()

        processed = load_events(db, records)

        print("\n========== INGESTION RESULTS ==========")

        print("Total articles:", len(articles))

        print(
            "Insufficient evidence:",
            statistics["insufficient_evidence"]
        )

        print(
            "Weak candidates:",
            statistics["weak_candidate"]
        )

        print(
            "Ambiguous matches excluded:",
            statistics["ambiguous_entity"]
        )

        print(
            "Industry context associations:",
            statistics["industry_context"]
        )

        print(
            "Inferred company disruptions:",
            statistics["inferred_company_disruption"]
        )

        print(
            "Unique event articles:",
            len({record["event_id"] for record in records})
        )

        print(
            "Relationships processed:",
            processed
        )

        print("=======================================")

    finally:

        db.close()


if __name__ == "__main__":
    main()