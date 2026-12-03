
import json
import time
from pathlib import Path

import requests
import trafilatura

BASE_DIR = Path(__file__).resolve().parents[2]

INPUT_FILE = BASE_DIR / "data" / "processed" / "news_articles.json"

BATCH_SIZE = 50
DELAY_SECONDS = 2


def load_articles():
    with open(INPUT_FILE, "r", encoding="utf-8") as file:
        return json.load(file)


def save_articles(articles):
    with open(INPUT_FILE, "w", encoding="utf-8") as file:
        json.dump(
            articles,
            file,
            indent=4,
            ensure_ascii=False
        )


def extract_text(article, session):
    try:
        response = session.get(
            article["url"],
            timeout=25,
            allow_redirects=True
        )

        response.raise_for_status()

        text = trafilatura.extract(
            response.text,
            url=response.url,
            include_comments=False,
            include_tables=False
        )

        if text and len(text.strip()) > 200:
            article["article_text"] = text
            article["resolved_url"] = response.url
            article["extraction_status"] = "success"
            return True

        article["extraction_status"] = "no_text_found"
        return False

    except requests.RequestException as error:
        article["extraction_status"] = "failed"
        article["extraction_error"] = str(error)[:300]
        return False

    except Exception as error:
        article["extraction_status"] = "failed"
        article["extraction_error"] = str(error)[:300]
        return False


def main():
    articles = load_articles()

    pending = [
        article for article in articles
        if article.get("extraction_status") == "pending"
    ]

    batch = pending[:BATCH_SIZE]

    if not batch:
        print("No pending articles to process.")
        return

    session = requests.Session()
    session.headers.update({
        "User-Agent": "Mozilla/5.0 AtmoGraph/1.0"
    })

    successful = 0
    failed = 0

    print("Total articles:", len(articles))
    print("Pending articles:", len(pending))
    print("Processing this batch:", len(batch))

    try:
        for index, article in enumerate(batch, start=1):
            print(f"\n[{index}/{len(batch)}] {article['title']}")

            if extract_text(article, session):
                successful += 1
                print("Article text extracted.")
            else:
                failed += 1
                print("Could not extract article text.")

            # Save progress after every article
            save_articles(articles)

            time.sleep(DELAY_SECONDS)

    finally:
        session.close()

    print("\n========== EXTRACTION RESULTS ==========")
    print("Successfully extracted:", successful)
    print("Failed or unavailable:", failed)
    print("Still pending:", len(pending) - len(batch))
    print("Updated file:", INPUT_FILE)
    print("========================================")


if __name__ == "__main__":
    main()
