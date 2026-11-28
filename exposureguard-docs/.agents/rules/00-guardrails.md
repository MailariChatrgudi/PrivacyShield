---
trigger: always_on
description: Security, privacy and scope guardrails for ExposureGuard
---
# Guardrails (always on)
1. **Privacy**: raw phone/email exist only (a) AES-256-GCM encrypted in `monitored_identifiers.value_encrypted`, (b) briefly in memory during a scan or email send. API responses and logs only ever contain the **masked** value.
2. **Matching** uses `value_hash` = HMAC-SHA256(normalised value, `HASH_PEPPER`). Phone normalised to `+91XXXXXXXXXX`, email lower-cased.
3. **Consent first**: scan endpoints must return 403 `CONSENT_REQUIRED` if the user has no consent row for the current version.
4. **Secrets** only in `.env` (never committed). Provide `.env.example`. `.env` is in `.gitignore`.
5. **SQL**: parameterised queries only (`?` placeholders). Never string-concatenate user input.
6. **Responses** use the envelope in `docs/06-API.md`. Errors use stable `code` values.
7. **Scope**: only requirements in `docs/03-REQUIREMENTS.md`. Ask before adding anything.
8. **One phase at a time**. Stop at the phase gate and wait for `approved phase N`.
9. **Honesty**: the app sends and tracks requests; it does not delete third-party data. UI copy must never promise otherwise.
10. Mock-source phone numbers are fictional test data. Never scan or contact real websites or real people.
