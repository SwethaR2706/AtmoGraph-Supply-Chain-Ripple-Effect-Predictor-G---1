
import json
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[2]

INPUT_FILE = (
    BASE_DIR
    / "data"
    / "processed"
    / "news_articles_nlp.json"
)


def main():

    with open(INPUT_FILE, "r", encoding="utf-8") as file:
        articles = json.load(file)

    for article in articles:

        matches = article["nlp"]["matched_companies"]
        disruptions = article["nlp"]["disruptions"]

        if not matches:
            continue

        print("\n" + "=" * 75)

        print("TITLE:", article.get("title"))
        print("PUBLISHED:", article.get("published_at"))
        print("SOURCE:", article.get("source"))
        print("SUMMARY:", article.get("summary"))

        print("\nCOMPANIES:")

        for company in matches:
            print(
                company["company_name"],
                "| ID:",
                company["company_id"]
            )

        print("\nDISRUPTIONS:")

        if disruptions:
            for disruption in disruptions:
                print(
                    disruption["category"],
                    "|",
                    disruption["matched_keywords"]
                )
        else:
            print("No disruption keyword detected")

    print("\n" + "=" * 75)


if __name__ == "__main__":
    main()
