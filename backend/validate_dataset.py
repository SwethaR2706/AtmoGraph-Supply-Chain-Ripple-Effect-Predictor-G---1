
import pandas as pd
from pathlib import Path

DATA_DIR = Path("data/raw")

companies = pd.read_csv(
    DATA_DIR / "sectivia-companies.csv",
    dtype={"id": str}
)

relations = pd.read_csv(
    DATA_DIR / "sectivia-relations.csv",
    dtype={"supplier_id": str, "customer_id": str}
)

# 1. Check company IDs
company_ids = set(companies["id"].str.strip().str.lower())

# 2. Check supplier and customer IDs
supplier_ids = set(
    relations["supplier_id"].dropna().str.strip().str.lower()
)

customer_ids = set(
    relations["customer_id"].dropna().str.strip().str.lower()
)

# 3. Find missing companies
missing_suppliers = supplier_ids - company_ids
missing_customers = customer_ids - company_ids

print("\n========== DATASET VALIDATION ==========")

print("Total companies:", len(companies))
print("Total relationships:", len(relations))

print("Unique suppliers:", len(supplier_ids))
print("Unique customers:", len(customer_ids))

print("\nMissing supplier IDs:", missing_suppliers)
print("Missing customer IDs:", missing_customers)

# 4. Check duplicate IDs
print("\nDuplicate company IDs:",
      companies["id"].duplicated().sum())

# 5. Check self-referencing relationships
self_links = (
    relations["supplier_id"].str.lower()
    == relations["customer_id"].str.lower()
)

print("Self-referencing relationships:", self_links.sum())

# 6. Display top connected suppliers
print("\nTop suppliers:")

print(
    relations["supplier_name"]
    .value_counts()
    .head(10)
)

# 7. Display relationship sectors
print("\nSupplier sectors:")

print(
    relations["supplier_sector"]
    .value_counts()
)

print("\n========== VALIDATION COMPLETE ==========")
