# Repository Structure

**Analysis Date:** 2026-11-27

## Directory Tree (`privacyshield/`)

```
privacyshield/
├── .agents/
│   └── skills/
│       ├── explain-code/SKILL.md     # Viva-focused code explanation workflow
│       └── privacy-review/SKILL.md   # Hard privacy rules checklist
├── .vscode/
│   └── extensions.json               # Recommended VS Code extensions
├── backend/
│   ├── db/
│   │   ├── __init__.py
│   │   ├── connection.py             # PyMySQL connection factory
│   │   └── schema.sql                # MySQL DDL (breaches, leaked_records, removal_requests)
│   ├── services/
│   │   ├── __init__.py
│   │   ├── hashing.py                # Email/phone normalisation & SHA-1/SHA-256 helpers
│   │   └── seed_data.py              # Synthetic database initializer & Faker seeder
│   ├── tests/
│   │   └── test_seed.py              # Pure unit tests for hashing & dataset generation
│   ├── .env                          # Local runtime secrets (gitignored)
│   ├── .env.example                  # Environment variable template
│   ├── app.py                        # Flask application factory & Day 1 routes
│   ├── config.py                     # Env-backed Config class
│   ├── pytest.ini                    # Pytest config (pythonpath = ., testpaths = tests)
│   └── requirements.txt              # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ComingSoon.jsx        # Placeholder wrapper for unbuilt Day 2-6 pages
│   │   │   └── Navbar.jsx            # Top navigation bar
│   │   ├── pages/
│   │   │   ├── About.jsx             # Placeholder (Day 6)
│   │   │   ├── Breaches.jsx          # Working breach list page (/api/breaches)
│   │   │   ├── Check.jsx             # Placeholder (Day 2)
│   │   │   ├── Requests.jsx          # Placeholder (Day 5)
│   │   │   └── Scan.jsx              # Placeholder (Day 4 / optional)
│   │   ├── App.jsx                   # Route table & layout shell
│   │   ├── index.css                 # Tailwind CSS v4 import
│   │   └── main.jsx                  # ReactDOM + BrowserRouter mount
│   ├── index.html                    # HTML shell
│   ├── package.json                  # Node scripts & dependencies
│   ├── package-lock.json
│   └── vite.config.js                # Vite + Tailwind plugin + /api proxy
├── .gitignore
├── AGENTS.md                         # Authoritative project spec, hard rules & Day 1-7 plan
└── README.md                         # Setup instructions & build status
```

## Key Entry Points
- **Backend API:** `backend/app.py` (`create_app()`)
- **DB Seeding CLI:** `backend/services/seed_data.py` (`python -m services.seed_data` from `backend/`)
- **Frontend App:** `frontend/src/main.jsx` -> `frontend/src/App.jsx`
- **Project Specification:** `AGENTS.md`
