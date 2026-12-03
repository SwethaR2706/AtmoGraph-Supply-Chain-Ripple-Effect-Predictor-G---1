
import json
import time
import re
import html
from pathlib import Path
from urllib.parse import quote

import feedparser
import requests

BASE_DIR = Path(__file__).resolve().parents[2]
OUTPUT_DIR = BASE_DIR / "data" / "processed"
OUTPUT_FILE = OUTPUT_DIR / "news_articles.json"

SEARCH_QUERIES = [
    '"supply chain disruption"',
    '"factory shutdown" OR "plant closure"',
    '"semiconductor shortage"',
    '"port strike" OR "shipping delay"',
    '"raw material shortage"'
]

RSS_URL = (
    "https://news.google.com/rss/search"
    "?q={query}&hl=en-IN&gl=IN&ceid=IN:en"
)


def clean_html(text):
    text = re.sub(r"<[^>]+>", " ", text or "")
    text = html.unescape(text)
    return re.sub(r"\s+", " ", text).strip()


def fetch_news():
    articles = {}
    headers = {"User-Agent": "Mozilla/5.0 AtmoGraph/1.0"}

    for query in SEARCH_QUERIES:
        print(f"\nSearching: {query}")

        url = RSS_URL.format(query=quote(query))

        try:
            response = requests.get(
                url,
                headers=headers,
                timeout=30
            )
            response.raise_for_status()

            feed = feedparser.parse(response.content)

            for entry in feed.entries:
                article_url = entry.get("link")

                if not article_url:
                    continue

                source = entry.get("source", {})

                articles[article_url] = {
                    "title": entry.get("title"),
                    "summary": clean_html(entry.get("summary", "")),
                    "url": article_url,
                    "published_at": entry.get("published"),
                    "source": source.get("title"),
                    "language": "en",
                    "article_text": None,
                    "text_source": "rss_summary",
                    "extraction_status": "summary_available"
                }

            print("Articles collected:", len(articles))

        except requests.RequestException as error:
            print("Request failed:", error)

        time.sleep(2)

    if not articles:
        raise RuntimeError("No articles collected.")

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    with open(OUTPUT_FILE, "w", encoding="utf-8") as file:
        json.dump(
            list(articles.values()),
            file,
            indent=4,
            ensure_ascii=False
        )

    print("\n========== NEWS COLLECTION ==========")
    print("Unique articles:", len(articles))
    print(
        "Articles with summaries:",
        sum(bool(a["summary"]) for a in articles.values())
    )
    print("Saved to:", OUTPUT_FILE)
    print("=====================================")


if __name__ == "__main__":
    fetch_news()
