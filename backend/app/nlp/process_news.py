
import json
import re
from pathlib import Path

import pandas as pd
import spacy


# =====================================================
# 1. FILE PATHS
# =====================================================

BASE_DIR = Path(__file__).resolve().parents[2]

NEWS_FILE = BASE_DIR / "data" / "processed" / "news_articles.json"
COMPANIES_FILE = BASE_DIR / "data" / "raw" / "sectivia-companies.csv"
OUTPUT_FILE = BASE_DIR / "data" / "processed" / "news_articles_nlp.json"


# =====================================================
# 2. LOAD SPACY MODEL
# =====================================================

print("Loading spaCy model...")
nlp = spacy.load("en_core_web_sm")


# =====================================================
# 3. DISRUPTION CATEGORIES
# =====================================================

DISRUPTION_KEYWORDS = {
    "factory_shutdown": [
        "factory shutdown",
        "plant closure",
        "factory closure",
        "production halted",
        "production suspended",
        "manufacturing halted",
        "halts operations",
        "shuts operations"
    ],

    "transportation_disruption": [
        "shipping delay",
        "port strike",
        "port closure",
        "cargo delay",
        "shipping disruption",
        "transport disruption"
    ],

    "material_shortage": [
        "raw material shortage",
        "material shortage",
        "component shortage",
        "parts shortage",
        "supply shortage"
    ],

    "semiconductor_shortage": [
        "semiconductor shortage",
        "chip shortage",
        "chip supply disruption"
    ],

    "supply_chain_disruption": [
        "supply chain disruption",
        "supply chain crisis",
        "supply chain shock"
    ],

    "natural_disaster": [
        "earthquake",
        "flood",
        "hurricane",
        "typhoon",
        "wildfire"
    ],

    "labor_disruption": [
        "workers strike",
        "labor strike",
        "labour strike",
        "industrial action",
        "worker walkout",
        "labour crunch"
    ]
}


# =====================================================
# 4. TEXT NORMALIZATION
# =====================================================

def normalize_name(name):
    """
    Convert company names and text into a
    consistent lowercase format.
    """

    return re.sub(
        r"[^a-z0-9]+",
        " ",
        str(name).lower()
    ).strip()


# =====================================================
# 5. LOAD COMPANY DATASET
# =====================================================

def load_company_names():

    companies = pd.read_csv(
        COMPANIES_FILE,
        dtype=str
    )

    company_lookup = {}

    legal_suffixes = {
        "inc",
        "incorporated",
        "corp",
        "corporation",
        "ltd",
        "limited",
        "llc",
        "plc",
        "company",
        "co"
    }

    for _, company in companies.iterrows():

        name = company["name"]

        if pd.isna(name):
            continue

        normalized = normalize_name(name)

        words = normalized.split()

        aliases = {normalized}

        # Remove legal suffixes
        while words and words[-1] in legal_suffixes:
            words.pop()

        if words:
            aliases.add(" ".join(words))

        # Handle names ending with .com
        if normalized.endswith(" com"):
            aliases.add(normalized[:-4].strip())

        company_data = {
            "id": company["id"],
            "name": name,
            "ticker": company.get("ticker")
        }

        for alias in aliases:

            if not alias:
                continue

            company_lookup.setdefault(alias, {})

            company_lookup[alias][company["id"]] = company_data

    return company_lookup


# =====================================================
# 6. MATCH COMPANIES IN ARTICLE TEXT
# =====================================================

def match_companies_in_text(text, company_lookup):

    normalized_text = normalize_name(text)

    matches = []

    # Match longer company names first
    aliases = sorted(
        company_lookup.keys(),
        key=len,
        reverse=True
    )

    matched_ids = set()

    for alias in aliases:

        # Ignore short and ambiguous names
        if len(alias) < 5:
            continue

        pattern = r"\b" + re.escape(alias) + r"\b"

        if not re.search(pattern, normalized_text):
            continue

        companies = company_lookup[alias]

        # Skip aliases shared by multiple companies
        if len(companies) != 1:
            continue

        company = next(iter(companies.values()))

        if company["id"] in matched_ids:
            continue

        matched_ids.add(company["id"])

        matches.append({
            "company_id": company["id"],
            "company_name": company["name"],
            "matched_entity": alias,
            "match_method": "article_text_exact_alias",
            "match_score": 100
        })

    return matches


# =====================================================
# 7. DETECT DISRUPTION EVENTS
# =====================================================

def detect_disruptions(text):

    detected = []

    normalized_text = normalize_name(text)

    for category, keywords in DISRUPTION_KEYWORDS.items():

        matched_keywords = []

        for keyword in keywords:

            normalized_keyword = normalize_name(keyword)

            pattern = (
                r"\b"
                + re.escape(normalized_keyword).replace(
                    r"\ ",
                    r"\s+"
                )
                + r"\b"
            )

            if re.search(pattern, normalized_text):

                matched_keywords.append(keyword)

        if matched_keywords:

            detected.append({
                "category": category,
                "matched_keywords": matched_keywords
            })

    return detected


# =====================================================
# 8. PROCESS INDIVIDUAL ARTICLE
# =====================================================

def process_article(article, company_lookup):

    title = article.get("title") or ""

    summary = article.get("summary") or ""

    text = f"{title}. {summary}".strip()

    # Run spaCy NER
    doc = nlp(text)

    organizations = set()
    locations = set()

    for entity in doc.ents:

        if entity.label_ == "ORG":

            organizations.add(
                entity.text.strip()
            )

        elif entity.label_ in ["GPE", "LOC", "FAC"]:

            locations.add(
                entity.text.strip()
            )

    # Match companies directly against the full article text
    matched_companies = match_companies_in_text(
        text,
        company_lookup
    )

    # Detect disruption categories
    # Detect disruption categories
    disruptions = detect_disruptions(text)

    # Determine whether the company and disruption
    # appear together in the article headline.
    title_normalized = normalize_name(title)

    company_in_title = any(
        normalize_name(company["company_name"]) in title_normalized
        for company in matched_companies
    )

    disruption_in_title = bool(
        detect_disruptions(title)
    )

# Initial evidence classification
    if not matched_companies or not disruptions:

        relevance_status = "insufficient_evidence"

    elif company_in_title and disruption_in_title:

        relevance_status = "candidate_needs_review"

    else:

        relevance_status = "weak_candidate"

    article["nlp"] = {

        "analysis_text_source": "title_and_rss_summary",

        "organizations": sorted(organizations),

        "locations": sorted(locations),

        "matched_companies": matched_companies,

        "disruptions": disruptions,
        
        "company_in_title": company_in_title,

        "disruption_in_title": disruption_in_title,

        "relevance_status": relevance_status,

        "evidence_text": title,

    }

    return article


# =====================================================
# 9. MAIN PROCESSING PIPELINE
# =====================================================

def main():

    print("Loading news articles...")

    with open(
        NEWS_FILE,
        "r",
        encoding="utf-8"
    ) as file:

        articles = json.load(file)

    print("Loading company database...")

    company_lookup = load_company_names()

    unique_company_ids = {
        company_id
        for alias_companies in company_lookup.values()
        for company_id in alias_companies
    }

    print(
        "Unique companies loaded:",
        len(unique_company_ids)
    )

    print("Processing news articles...")

    processed = []

    for index, article in enumerate(
        articles,
        start=1
    ):

        result = process_article(
            article,
            company_lookup
        )

        processed.append(result)

        if index % 50 == 0:

            print(
                f"Processed {index}/{len(articles)} articles"
            )

    # Save NLP output
    OUTPUT_FILE.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    with open(
        OUTPUT_FILE,
        "w",
        encoding="utf-8"
    ) as file:

        json.dump(
            processed,
            file,
            indent=4,
            ensure_ascii=False
        )

    # =================================================
    # 10. STATISTICS
    # =================================================

    articles_with_orgs = sum(
        bool(article["nlp"]["organizations"])
        for article in processed
    )

    articles_with_companies = sum(
        bool(article["nlp"]["matched_companies"])
        for article in processed
    )

    articles_with_disruptions = sum(
        bool(article["nlp"]["disruptions"])
        for article in processed
    )

    unique_matched_companies = {
        company["company_id"]
        for article in processed
        for company in article["nlp"]["matched_companies"]
    }

    total_matches = sum(
        len(article["nlp"]["matched_companies"])
        for article in processed
    )

    print("\n========== NLP PROCESSING RESULTS ==========")

    print("Total articles:", len(processed))

    print("Articles with organizations:", articles_with_orgs)

    print(
        "Articles matching known companies:",
        articles_with_companies
    )

    print(
        "Unique matched companies:",
        len(unique_matched_companies)
    )

    print("Total company matches:", total_matches)

    print(
        "Articles with disruption indicators:",
        articles_with_disruptions
    )

    print("Saved to:", OUTPUT_FILE)

    print("============================================")


if __name__ == "__main__":
    main()
