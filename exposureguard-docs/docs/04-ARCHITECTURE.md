# 04 – Architecture (clean and simple)

## 1. Big picture (three deployable parts)
```
 Browser (React SPA, :5173)
     |  HTTPS / JSON  (Bearer JWT)
     v
 API Server (Express, :5000) ------------- SMTP (Ethereal in dev)
     |            |    \
     |            |     \--- XposedOrNot API (email breaches)
     v            v
  MySQL (:3306)  Mock-Sources (Express, :5001)  <- fake listing websites (HTML)
```
Why three parts: the **mock-sources** app plays the role of "the internet" so we can demo scanning safely; the **server** is our real product; the **client** is the UI.

## 2. Server layers (one direction only: down)
```
routes        -> URL + middleware chain only
controllers   -> read request, call a service, send response
services      -> business rules (consent check, scan, mask, email)
repositories  -> SQL queries only (one file per table)
db / utils    -> pool, crypto, masking, logger
```
Rule: a layer may call only the layer directly below it. This is what we explain in viva as "separation of concerns".

## 3. Folder structure
```
server/
|- package.json  .env.example
|- scripts/verify/phase0.mjs ... phase9.mjs
`- src/
   |- server.js            (starts HTTP server)
   |- app.js               (express app, middleware, routes)
   |- config/ env.js db.js mailer.js
   |- routes/ index.js auth.routes.js consent.routes.js identifier.routes.js
   |           scan.routes.js removal.routes.js dashboard.routes.js admin.routes.js account.routes.js
   |- controllers/ (same names, *.controller.js)
   |- services/ auth.service.js consent.service.js identifier.service.js otp.service.js
   |             breach.service.js listingScan.service.js scan.service.js
   |             removal.service.js mail.service.js dashboard.service.js
   |- repositories/ user.repo.js consent.repo.js identifier.repo.js otp.repo.js source.repo.js
   |                 scan.repo.js finding.repo.js breachCache.repo.js removal.repo.js
   |- middleware/ auth.js requireRole.js requireConsent.js validate.js rateLimit.js error.js
   |- utils/ crypto.js hash.js mask.js normalize.js response.js asyncHandler.js logger.js
   |- emails/ erasureRequest.template.js
   `- db/ migrations/*.sql  seeds/*.js  migrate.js  seed.js

client/src/
|- main.jsx App.jsx
|- routes/ (router, ProtectedRoute, AdminRoute)
|- pages/public/ Home Problem Solution HowItWorks Privacy About
|- pages/app/ Login Register Consent Identifiers Scan Requests History Dashboard
|- pages/admin/ Sources Requests
|- components/ ui/ layout/ motion/ three/
|- lib/ api.js config.js auth.js format.js
`- styles/ tokens.css index.css

mock-sources/
|- package.json
`- src/ server.js sites.json people.json render.js
```

## 4. Key flows
**Scan (phone):** Client POST /scans -> auth -> requireConsent -> scan.service creates scan(running) -> loads active listing sources -> for each source (parallel, 5 s timeout) GET `mock/site/:slug/directory?phone=` -> Cheerio parses `.listing-card` -> matches create findings with masked snippet -> scan(completed) -> client fetches /scans/:id.
**Scan (email):** same entry; breach.service looks up `breach_cache` by email hash; if fresh use it; else call XposedOrNot once, store raw JSON, create one finding per breach name.
**Removal:** POST /removal-requests {findingIds} -> for each finding: source has contact? yes -> create request(pending) + send email; no -> request(not_removable). Admin PATCH status later.

## 5. Security design
- bcrypt for passwords. JWT (HS256, `JWT_EXPIRES_IN`) verified in `auth` middleware.
- Identifiers: HMAC-SHA256 hash (matching/uniqueness), AES-256-GCM ciphertext (needed to scan and email), masked string (display).
- `helmet`, restricted CORS, rate limits on login/OTP/scan, parameterised SQL, request validation.
- Consent checked server-side.

## 6. Error and response model
Envelope: `{ success, data, error: { code, message } }`. Codes are stable strings (see API doc). One error middleware converts thrown `AppError(code, message, status)` into the envelope.

## 7. Why these choices (viva-ready)
- Express + MySQL + React: known stack, fast to build, widely used in industry.
- Raw SQL: demonstrates database knowledge; small schema.
- Layered code: easy to test and explain.
- Mock sources: safe, legal, repeatable demo; real sites are future scope.

## 8. Diagrams to draw for the report
Context diagram | Component diagram (above) | DFD level 0 and 1 | ER diagram | Use case diagram | Sequence: scan | Sequence: authorise removal | Deployment diagram (three processes + MySQL).
