# ExposureGuard

> VTU 5th-semester mini project · Team: [TEAM NAMES] · Guide: [GUIDE] · [COLLEGE] · [YEAR]

A web app that helps Indian users discover where their phone number and email are exposed online and request data removal.

**Academic project. Not a commercial service. Not affiliated with any government body.**

---

## Prerequisites (Windows 11)

Install these before you begin:

| Tool | Version | Download |
|---|---|---|
| Node.js | 20 or 22 LTS | https://nodejs.org |
| MySQL | 8.x | https://dev.mysql.com/downloads/mysql/ |
| Git | latest | https://git-scm.com |

---

## First-time setup

Open **PowerShell** in the project root.

```powershell
# 1. Install root dependencies (concurrently)
npm install

# 2. Install server dependencies
npm install --prefix server

# 3. Install mock-sources dependencies
npm install --prefix mock-sources

# 4. Install client dependencies
npm install --prefix client

# 5. Create your .env file
Copy-Item server\.env.example server\.env
# Then open server\.env in VS Code and fill in DB_PASSWORD, etc.
```

---

## Running in development

```powershell
# From the project root – starts all three apps at once:
npm run dev
```

| App | URL |
|---|---|
| Client (React) | http://localhost:5173 |
| Server (API) | http://localhost:5000/api/v1/health |
| Mock sources | http://localhost:5001/health |

---

## Database setup (Phase 1 onwards)

```powershell
# Create the database in MySQL first:
# mysql -u root -p -e "CREATE DATABASE exposureguard;"

# Then run migrations and seeds:
npm run db:migrate
npm run db:seed
```

---

## Verifying a phase

```powershell
# Make sure the server and mock-sources are already running in another terminal.
npm run verify:phase0
```

---

## Project layout

```
exposureguard/
├── package.json          Root scripts (dev, verify:phaseN)
├── server/               Express API (:5000)
├── mock-sources/         Fake listing websites (:5001)
├── client/               React + Vite + Tailwind (:5173)
└── exposureguard-docs/   Planning docs and phase files
```

---

## If a port is already in use (PowerShell)

```powershell
netstat -ano | findstr :5000   # find the PID
Stop-Process -Id <PID> -Force
```
