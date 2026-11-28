# 03 – Requirements
Priority: **M** must, **S** should, **C** could. Phases map to `10-PHASES_OVERVIEW.md`.

## Functional
| ID | Requirement | Pri | Phase |
|---|---|---|---|
| FR-01 | Register with name, email, password | M | 2 |
| FR-02 | Login/logout, JWT issued | M | 2 |
| FR-03 | Show consent statement, store agreement with version + timestamp; scans blocked without it | M | 2 |
| FR-04 | Add phone number; verify via simulated OTP | M | 4 |
| FR-05 | Add email to monitor | M | 4 |
| FR-06 | Check email with XposedOrNot and store results | M | 4 |
| FR-07 | Reuse cached email result within `XON_CACHE_HOURS` | M | 4 |
| FR-08 | Scan mock listing sites for the verified phone | M | 5 |
| FR-09 | Show findings masked | M | 5 |
| FR-10 | Select findings and "Authorise removal" | M | 6 |
| FR-11 | Generate and send erasure request email to source contact | M | 6 |
| FR-12 | Request status: pending / removed / not_removable | M | 6 |
| FR-13 | Dashboard counts: tracked, removed, pending, not removable | M | 7 |
| FR-14 | Admin add/edit/deactivate sources + contact emails | S | 6 |
| FR-15 | Admin updates request status | M | 6 |
| FR-16 | User sees scan + request history | S | 7 |
| FR-17 | User deletes account and all stored identifiers | S | 7 |
| FR-18 | Admin views all requests | C | 6 |
| FR-19 | Public marketing website (home, problem, solution, how it works, privacy, about) | M | 8 |

## Non-functional
| ID | Requirement | How |
|---|---|---|
| NFR-01 | Passwords hashed | bcrypt (cost 10-12) |
| NFR-02 | Protected routes need valid token; admin routes need role | JWT middleware + role middleware |
| NFR-03 | Input validated server-side | express-validator |
| NFR-04 | Raw identifiers never in API output/logs | masking + AES-GCM at rest |
| NFR-05 | Consent before any scan | middleware `requireConsent` |
| NFR-06 | Handle API rate limit (HTTP 429) gracefully | catch, return `RATE_LIMITED`, show message |
| NFR-07 | Scan finishes quickly | parallel source requests, 5 s timeout each, cached email results |
| NFR-08 | Responsive UI, accessible | Tailwind, semantic HTML, reduced-motion support |
| NFR-09 | Modular, readable code | layered architecture |
| NFR-10 | Public site performs well | lazy 3D, budgets in design doc |

## Roles
| Role | Access |
|---|---|
| user | own identifiers, scans, findings, requests, dashboard |
| admin | sources, all requests, status updates |

## Use cases
UC-01 Register/login | UC-02 Give consent | UC-03 Verify phone | UC-04 Check email | UC-05 Scan listings | UC-06 Select and authorise removal | UC-07 Send erasure email | UC-08 View dashboard | UC-09 Manage sources | UC-10 Update request status.

### UC-06 (reference format)
Actor: User. Pre: logged in, consent on record, scan has findings.
Main: open results -> system lists masked findings + removable flag -> user ticks findings -> clicks Authorise removal -> system creates one request per finding (pending) -> sends emails -> dashboard counts update.
Alt: source has no contact email -> request created as `not_removable`, no email sent, user told why.
Post: every selected finding has a stored request.

## Out of scope
Payments/subscription, real-site scanning, real SMS OTP, name/address scanning, mobile app.
