# 06 – API (base `/api/v1`, JSON)

## Envelope
Success: `{ "success": true, "data": {...} }`
Error: `{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [...] } }`
Auth header: `Authorization: Bearer <jwt>`.

## Error codes
`VALIDATION_ERROR 400` | `UNAUTHENTICATED 401` | `FORBIDDEN 403` | `CONSENT_REQUIRED 403` | `NOT_FOUND 404` | `CONFLICT 409` | `OTP_INVALID 400` | `OTP_EXPIRED 400` | `NOT_VERIFIED 403` | `RATE_LIMITED 429` | `UPSTREAM_ERROR 502` | `INTERNAL 500`

## Endpoints
| Method | Path | Auth | Body / Query | Returns |
|---|---|---|---|---|
| GET | /health | - | - | `{status:"ok", db:true}` |
| POST | /auth/register | - | name, email, password (min 8) | user + token |
| POST | /auth/login | - | email, password | user + token |
| GET | /auth/me | user | - | user (+ `hasConsent`) |
| GET | /consent/current | user | - | `{version, statement, accepted}` |
| POST | /consent | user | `{version}` | `{accepted:true, agreedAt}` |
| GET | /identifiers | user | - | list (masked only) |
| POST | /identifiers | user+consent | `{type:"phone"\|"email", value}` | identifier (masked) |
| DELETE | /identifiers/:id | user | - | `{deleted:true}` |
| POST | /identifiers/:id/otp/send | user | - | `{sent:true, devOtp?}` (devOtp only in development) |
| POST | /identifiers/:id/otp/verify | user | `{code}` | `{verified:true}` |
| POST | /scans | user+consent | `{identifierId}` (must be verified) | scan summary (status, counts) |
| GET | /scans | user | - | list |
| GET | /scans/:id | user | - | scan + findings (masked) |
| POST | /removal-requests | user+consent | `{findingIds:[...]}` | created requests with statuses |
| GET | /removal-requests | user | `?status=` | list |
| POST | /removal-requests/:id/resend | user | - | re-sends email for a `pending` request whose email failed |
| GET | /dashboard/summary | user | - | `{identifiers, scans, exposures, tracked, removed, pending, notRemovable}` |
| DELETE | /account | user | `{password}` | `{deleted:true}` |
| GET | /admin/sources | admin | - | list |
| POST | /admin/sources | admin | name, slug, type, base_url, contact_email | source |
| PUT | /admin/sources/:id | admin | fields | source |
| PATCH | /admin/sources/:id/active | admin | `{isActive}` | source |
| GET | /admin/removal-requests | admin | `?status=` | list (user name + masked value) |
| PATCH | /admin/removal-requests/:id/status | admin | `{status:"removed"\|"not_removable"\|"pending", note?}` | request |

## Example: scan response (masked)
```json
{ "success": true, "data": { "id": 12, "status": "completed", "findings": [
  { "id": 31, "source": "CityDirectory (mock)", "type": "listing",
    "title": "Public listing", "maskedSnippet": "+91 XXXXX XX210", "removable": true } ] } }
```

## Notes for the implementer
- XposedOrNot call: `GET {XON_BASE_URL}/check-email/{email}` (no key). On first run in Phase 4, call it once with a test email, save the raw response to `docs/samples/xon-sample.json`, and **write the parser against that real sample**. Handle: found, not found (`Error: Not found` / 404), 429, timeout.
- Rate-limit upstream calls: at most one XposedOrNot call per 1 s; always check cache first.
