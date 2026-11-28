# 05 – Database (MySQL 8, InnoDB, utf8mb4)
Database: `exposureguard`. Migrations are numbered SQL files. IDs are `BIGINT UNSIGNED AUTO_INCREMENT`. Timestamps `DATETIME DEFAULT CURRENT_TIMESTAMP`.

## ER overview
```
users 1--* consents
users 1--* monitored_identifiers 1--* otp_codes
users 1--* scans *--1 monitored_identifiers
scans 1--* findings *--1 sources
findings 1--0..1 removal_requests *--1 sources
users 1--* removal_requests
breach_cache (email_hash) standalone, referenced logically by breach scans
audit_logs (optional)
```

## Tables
### users
id PK | name VARCHAR(100) NOT NULL | email VARCHAR(190) UNIQUE NOT NULL | password_hash VARCHAR(100) NOT NULL | role ENUM('user','admin') DEFAULT 'user' | created_at

### consents
id PK | user_id FK users ON DELETE CASCADE | consent_version VARCHAR(20) | statement_text TEXT | agreed_at | UNIQUE(user_id, consent_version)

### monitored_identifiers
id PK | user_id FK CASCADE | type ENUM('phone','email') | value_hash CHAR(64) | value_encrypted VARCHAR(512) (iv:tag:ciphertext, base64) | value_masked VARCHAR(100) | is_verified TINYINT(1) DEFAULT 0 | verified_at NULL | created_at | UNIQUE(user_id, type, value_hash)
Note: email identifiers are marked verified automatically in MVP (state this limitation); phone requires OTP.

### otp_codes
id PK | identifier_id FK CASCADE | code_hash CHAR(64) | expires_at | attempts TINYINT DEFAULT 0 | used_at NULL | created_at

### sources
id PK | name VARCHAR(120) | slug VARCHAR(60) | type ENUM('listing','breach') | base_url VARCHAR(255) NULL | contact_email VARCHAR(190) NULL | is_active TINYINT(1) DEFAULT 1 | created_at | UNIQUE(type, slug)
Breach sources are created lazily the first time a breach name appears (slug = slugified breach name, contact_email NULL).

### breach_cache
id PK | email_hash CHAR(64) UNIQUE | status ENUM('found','not_found') | response_json JSON | fetched_at

### scans
id PK | user_id FK CASCADE | identifier_id FK CASCADE | status ENUM('running','completed','partial','failed') | error_message VARCHAR(255) NULL | started_at | finished_at NULL

### findings
id PK | scan_id FK CASCADE | identifier_id FK | source_id FK | title VARCHAR(200) | masked_snippet VARCHAR(255) | details_json JSON NULL | removable TINYINT(1) | detected_at | UNIQUE(scan_id, source_id, title)
`removable` = source.contact_email IS NOT NULL at the time of the scan.

### removal_requests
id PK | user_id FK CASCADE | finding_id FK UNIQUE | source_id FK | status ENUM('pending','removed','not_removable') | email_subject VARCHAR(200) NULL | email_sent_at NULL | email_message_id VARCHAR(255) NULL | email_preview_url VARCHAR(500) NULL | admin_note VARCHAR(255) NULL | created_at | updated_at ON UPDATE | resolved_at NULL

### audit_logs (optional, S)
id | user_id NULL | action VARCHAR(60) | entity VARCHAR(40) | entity_id | created_at

## Indexes
`findings(scan_id)`, `scans(user_id, started_at)`, `removal_requests(user_id, status)`, `monitored_identifiers(user_id)`.

## Normalisation note (viva)
Tables are in 3NF: user facts in `users`; identifier facts in `monitored_identifiers`; source facts (including contact email) only in `sources`, so changing a contact email updates one row. `findings` stores `title/masked_snippet` as facts of a specific scan result (intentional, because results are a snapshot in time).

## Seeds
1. Admin user: `admin@exposureguard.test` / password from `ADMIN_SEED_PASSWORD` env (default shown in README only for dev).
2. Sources: the 8 mock sites (see `08-MOCK_SOURCES.md`), 6 with contact emails, 2 without.
3. Optional demo user with fake data.

## Deleting an account
`DELETE FROM users WHERE id=?` cascades to consents, identifiers, otp, scans, findings, requests. Verify that no orphan rows remain.
