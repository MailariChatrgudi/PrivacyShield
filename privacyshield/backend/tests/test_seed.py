"""These tests need no MySQL server."""
from services.hashing import normalise_email, normalise_phone, sha1_hex, sha256_hex
from services.seed_data import (DEMO_EMAIL, DEMO_PASSWORD, build_dataset)


def test_email_normalisation():
    assert normalise_email("  JOHN@Gmail.com ") == "john@gmail.com"


def test_phone_normalisation():
    assert normalise_phone("+91 98765 43210") == "9876543210"
    assert normalise_phone("098765-43210") == "9876543210"


def test_known_hashes():
    assert sha1_hex("password") == "5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8"
    assert len(sha256_hex("a@b.co")) == 64


def test_dataset_size_and_demo_user():
    dataset = build_dataset()
    assert len(dataset) == 5
    assert sum(len(records) for _, records in dataset) == 2000
    hits = [breach[0] for breach, records in dataset
            if any(r[0] == sha256_hex(DEMO_EMAIL) for r in records)]
    assert len(hits) == 3
    assert any(r[2] == sha1_hex(DEMO_PASSWORD) for r in dataset[0][1])


def test_records_match_data_classes():
    for breach, records in build_dataset():
        classes = breach[3].split(",")
        for email, phone, password in records:
            assert (email is not None) == ("email" in classes)
            assert (phone is not None) == ("phone" in classes)
            assert (password is not None) == ("password" in classes)


def test_contacts_use_reserved_domain():
    assert all(breach[5].endswith(".example") for breach, _ in build_dataset())
