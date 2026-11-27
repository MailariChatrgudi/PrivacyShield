# PrivacyShield

A hash-based personal data leak checker (college mini project). **All data is synthetic.**

Stack: React + Tailwind (Vite), Python + Flask, MySQL.

## Setup

Needs Python 3.10+, Node 20.19+ or 22.12+, and a running MySQL 8 server.

1. Create a MySQL user (run in the `mysql` shell as root):
   ```sql
   CREATE USER 'privacyshield'@'localhost' IDENTIFIED BY 'change-me';
   GRANT ALL PRIVILEGES ON privacyshield.* TO 'privacyshield'@'localhost';
   ```
2. Backend setup:
   ```bash
   cd backend
   python -m venv .venv
   source .venv/bin/activate        # Windows: .venv\Scripts\activate
   pip install -r requirements.txt
   cp .env.example .env             # Windows: copy .env.example .env
   ```
   Put your MySQL password in `.env`.
3. Create and seed the database: `python -m services.seed_data`
   (this **resets** all tables each time).
4. Start the API: `python app.py`
5. In a second terminal: `cd frontend`, `npm install`, `npm run dev`,
   then open http://localhost:5173

Tests: `cd backend && pytest`

## Demo values (synthetic)

| Type | Value | Appears in |
|---|---|---|
| Email | demo@example.com | ShopEasy, FoodDash, EduLearn |
| Phone | 9876543210 | ShopEasy, FoodDash |
| Password | password123 | breaches that leaked passwords |

## Build status

- [x] Day 1: skeleton, schema, Faker seed (plus `/api/breaches` and its page)
- [ ] Day 2: password range API and browser hashing
- [ ] Day 3: email/phone range API and result cards
- [ ] Day 4: scanner, masking, file upload
- [ ] Day 5: removal requests
- [ ] Day 6: risk score, explainer, tests, validation, rate limit
- [ ] Day 7: report, PPT, demo script, viva prep
