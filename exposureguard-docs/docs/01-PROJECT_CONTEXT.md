# 01 – Project Context

## One paragraph
ExposureGuard (working title) helps an Indian user see where their personal information is exposed and request its removal. The user registers, gives consent, verifies a phone number (simulated OTP) and adds an email. The system checks the email against the XposedOrNot breach API and scans our own **mock listing websites** for the phone number. Results are shown **masked**. The user chooses findings and authorises removal. The system sends an **erasure-request email** to the source's contact address and tracks the status on a dashboard: **Pending, Removed, Not removable**. An admin updates statuses after a reply arrives.

## Problem
People get unwanted calls/messages because their phone number and email appear on many sites and in breached data. They do not know where, and removal means contacting each organisation separately. There is no single place to discover exposure, give consent and track requests.

## Inspiration (be honest in viva)
Inspired by a public social-media video asking for a data-removal service for India. Design, architecture, database and code are the team's own.

## What it is NOT
- Not a tool that deletes data from other companies. It sends and tracks requests only.
- Not a scraper of real websites. Phone scanning runs on **mock sources** we control.
- Not a guarantee of fewer spam calls.
- No payments/subscription (future scope).

## Users
- **User** – registers, consents, verifies, scans, authorises removal, views dashboard.
- **Admin** – manages sources + contact emails, updates request status.
- **External systems** – XposedOrNot API, mock-sources service, SMTP server.

## Core flow
Register -> Login -> Consent -> Add phone -> Verify OTP -> Scan (email: API+cache, phone: mock sites) -> Masked results -> Select + Authorise -> Emails sent (status Pending) -> Admin sets Removed / Not removable -> Dashboard updates.

## Glossary
- **Identifier**: a phone number or email the user monitors.
- **Source**: a place data may appear (a mock listing site, or a breach name).
- **Finding**: one place where an identifier was found, from one scan.
- **Removal request**: a stored request + email for one finding.
- **Masked value**: display-safe form, e.g. `+91 XXXXX XX123`, `a***@gmail.com`.
- **Hash (HMAC)**: one-way value used for matching/uniqueness. **Encrypted value**: reversible (AES-256-GCM) copy needed to scan and email.

## Honest limitations (use in docs and viva)
Limited sources; real sites not scanned; OTP simulated; removal depends on each organisation's reply; free breach API has rate limits (about 25/hour, 100/day per IP, verify in docs); no guarantee on spam reduction.

## Future scope
Subscription + Razorpay, real SMS OTP, more real sources after legal review, name/address scanning, scheduled re-scans + alerts, mobile app.

## Legal note
Read the Digital Personal Data Protection Act, 2023 from the official text before citing it. Say the design follows *principles* (consent, erasure request). Never claim legal compliance.
