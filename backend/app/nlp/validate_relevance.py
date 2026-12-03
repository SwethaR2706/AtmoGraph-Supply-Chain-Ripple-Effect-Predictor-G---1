import json
from pathlib import Path
from collections import Counter

BASE_DIR = Path(__file__).resolve().parents[2]

NEWS_FILE = (
    BASE_DIR / "data" / "processed" / "news_articles_nlp.json"
)

with open(NEWS_FILE, "r", encoding="utf-8") as file:
    articles = json.load(file)

status_counts = Counter()

print("\n========== RELEVANCE VALIDATION ==========\n")

for article in articles:

    nlp = article.get("nlp", {})

    status = nlp.get("relevance_status", "unclassified")

    status_counts[status] += 1

    companies = nlp.get("matched_companies", [])
    disruptions = nlp.get("disruptions", [])

    if not companies:
        continue

    print("Title:", article["title"])

    print(
        "Companies:",
        ", ".join(c["company_name"] for c in companies)
    )

    print(
        "Disruptions:",
        ", ".join(d["category"] for d in disruptions)
        or "None"
    )

    print("Company in title:", nlp.get("company_in_title"))

    print("Disruption in title:", nlp.get("disruption_in_title"))

    print("Relevance:", status)

    print("-" * 75)

print("\n========== RELEVANCE SUMMARY ==========")

print("Total articles:", len(articles))

for status, count in status_counts.items():
    print(f"{status}: {count}")

print("=======================================")