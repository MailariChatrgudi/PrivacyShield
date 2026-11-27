"""Create the database and fill it with SYNTHETIC breach data.

Run from the backend folder:  python -m services.seed_data
"""
import random
from pathlib import Path

from faker import Faker

from config import Config
from db.connection import get_connection
from services.hashing import (normalise_email, normalise_phone, sha1_hex,
                              sha256_hex)

SCHEMA_FILE = Path(__file__).resolve().parent.parent / "db" / "schema.sql"
RECORDS_PER_BREACH = 400  # 5 breaches x 400 = 2,000 records

# (name, date, description, data_classes, severity, contact_email)
BREACHES = [
    ("ShopEasy (synthetic)", "2024-03-14",
     "A database backup was left in a publicly readable cloud storage bucket.",
     "email,phone,password", 5, "privacy@shopeasy-demo.example"),
    ("FoodDash (synthetic)", "2023-11-02",
     "SQL injection in the order search page exposed the customer table.",
     "email,phone", 3, "privacy@fooddash-demo.example"),
    ("EduLearn (synthetic)", "2025-01-20",
     "A staff member was phished and the attacker exported student accounts.",
     "email,password", 4, "privacy@edulearn-demo.example"),
    ("FitTrack (synthetic)", "2022-07-09",
     "An API returned any user's profile without checking who was asking.",
     "email,phone", 2, "privacy@fittrack-demo.example"),
    ("GameZone (synthetic)", "2025-08-28",
     "Passwords reused from other leaks were used to take over accounts.",
     "email,password", 4, "privacy@gamezone-demo.example"),
]

# Fixed values so the live demo has predictable "found" results.
DEMO_EMAIL = "demo@example.com"
DEMO_PHONE = "9876543210"
DEMO_PASSWORD = "password123"
DEMO_BREACHES = (0, 1, 2)  # positions in BREACHES that contain the demo user

# Repeated on purpose, so some passwords get a high breach count.
COMMON_PASSWORDS = ["123456", "qwerty", "iloveyou", "welcome1", DEMO_PASSWORD]


def make_record(fake: Faker, data_classes: str) -> tuple:
    """Return (email_hash, phone_hash, pwd_hash); None if not leaked."""
    classes = data_classes.split(",")
    email = phone = password = None
    if "email" in classes:
        email = sha256_hex(normalise_email(fake.email()))
    if "phone" in classes:
        number = f"{random.randint(6, 9)}{random.randint(0, 999_999_999):09d}"
        phone = sha256_hex(normalise_phone(number))
    if "password" in classes:
        raw = (random.choice(COMMON_PASSWORDS) if random.random() < 0.2
               else fake.password(length=10))
        password = sha1_hex(raw)
    return email, phone, password


def demo_record(data_classes: str) -> tuple:
    """The demo user's row, limited to what that breach leaked."""
    classes = data_classes.split(",")
    return (
        sha256_hex(DEMO_EMAIL) if "email" in classes else None,
        sha256_hex(DEMO_PHONE) if "phone" in classes else None,
        sha1_hex(DEMO_PASSWORD) if "password" in classes else None,
    )


def build_dataset(seed: int = 42) -> list[tuple]:
    """Return [(breach_row, [record, ...]), ...]. Same seed, same data."""
    random.seed(seed)
    Faker.seed(seed)
    fake = Faker("en_IN")
    dataset = []
    for position, breach in enumerate(BREACHES):
        data_classes = breach[3]
        records = [make_record(fake, data_classes)
                   for _ in range(RECORDS_PER_BREACH)]
        if position in DEMO_BREACHES:
            records[0] = demo_record(data_classes)
        dataset.append((breach, records))
    return dataset


def create_database() -> None:
    """Create the database if it is missing, then (re)create the tables."""
    conn = get_connection(use_database=False)
    with conn, conn.cursor() as cur:
        cur.execute(f"CREATE DATABASE IF NOT EXISTS `{Config.DB_NAME}` "
                    "CHARACTER SET utf8mb4")
        cur.execute(f"USE `{Config.DB_NAME}`")
        lines = [line for line in SCHEMA_FILE.read_text().splitlines()
                 if not line.strip().startswith("--")]
        for statement in "\n".join(lines).split(";"):
            if statement.strip():
                cur.execute(statement)
        conn.commit()


def load(dataset: list[tuple]) -> int:
    """Insert the dataset and return the number of leaked records."""
    total = 0
    conn = get_connection()
    with conn, conn.cursor() as cur:
        for breach, records in dataset:
            cur.execute(
                "INSERT INTO breaches (name, breach_date, description, "
                "data_classes, severity, contact_email) "
                "VALUES (%s, %s, %s, %s, %s, %s)", breach)
            breach_id = cur.lastrowid
            cur.executemany(
                "INSERT INTO leaked_records (breach_id, email_sha256, "
                "phone_sha256, pwd_sha1) VALUES (%s, %s, %s, %s)",
                [(breach_id, *record) for record in records])
            total += len(records)
        conn.commit()
    return total


def main() -> None:
    create_database()
    total = load(build_dataset())
    print(f"Seeded {len(BREACHES)} breaches and {total} synthetic records.")


if __name__ == "__main__":
    main()
