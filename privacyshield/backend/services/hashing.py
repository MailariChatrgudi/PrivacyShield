"""Normalisation and hashing. The browser must apply the same rules later."""
import hashlib
import re


def normalise_email(email: str) -> str:
    """JOHN@Gmail.com and john@gmail.com must give the same hash."""
    return email.strip().lower()


def normalise_phone(phone: str) -> str:
    """Keep the last 10 digits, so +91 98765 43210 matches 9876543210."""
    return re.sub(r"\D", "", phone)[-10:]


def sha256_hex(value: str) -> str:
    """Lowercase hex, used for emails and phones."""
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def sha1_hex(value: str) -> str:
    """Uppercase hex, used for passwords (same format as public lists)."""
    return hashlib.sha1(value.encode("utf-8")).hexdigest().upper()
