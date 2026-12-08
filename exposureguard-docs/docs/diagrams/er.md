# ExposureGuard – Entity Relationship Diagram

Matches MySQL schema defined in `docs/05-DATABASE.md` and `server/src/db/migrations/001..007`.

```mermaid
erDiagram
    users ||--o{ consents : "gives"
    users ||--o{ monitored_identifiers : "owns"
    users ||--o{ scans : "runs"
    users ||--o{ removal_requests : "authorises"
    users ||--o{ audit_logs : "performs"

    monitored_identifiers ||--o{ otp_codes : "verified_by"
    monitored_identifiers ||--o{ scans : "scanned_in"
    monitored_identifiers ||--o{ findings : "exposed_in"

    scans ||--o{ findings : "produces"
    sources ||--o{ findings : "origin_of"
    sources ||--o{ removal_requests : "sent_to"
    findings ||--o| removal_requests : "addressed_by"

    users {
        bigint id PK
        varchar name
        varchar email UK
        varchar password_hash
        enum role "user | admin"
        datetime created_at
    }

    consents {
        bigint id PK
        bigint user_id FK
        varchar consent_version
        text statement_text
        datetime agreed_at
    }

    monitored_identifiers {
        bigint id PK
        bigint user_id FK
        enum type "phone | email"
        char value_hash
        varchar value_encrypted
        varchar value_masked
        tinyint is_verified
        datetime verified_at
        datetime created_at
    }

    otp_codes {
        bigint id PK
        bigint identifier_id FK
        char code_hash
        datetime expires_at
        tinyint attempts
        datetime used_at
        datetime created_at
    }

    sources {
        bigint id PK
        varchar name
        varchar slug
        enum type "listing | breach"
        varchar base_url
        varchar contact_email
        tinyint is_active
        datetime created_at
    }

    breach_cache {
        bigint id PK
        char email_hash UK
        enum status "found | not_found"
        json response_json
        datetime fetched_at
    }

    scans {
        bigint id PK
        bigint user_id FK
        bigint identifier_id FK
        enum status "running | completed | partial | failed"
        varchar error_message
        datetime started_at
        datetime finished_at
    }

    findings {
        bigint id PK
        bigint scan_id FK
        bigint identifier_id FK
        bigint source_id FK
        varchar title
        varchar masked_snippet
        json details_json
        tinyint removable
        datetime detected_at
    }

    removal_requests {
        bigint id PK
        bigint user_id FK
        bigint finding_id FK
        bigint source_id FK
        enum status "pending | removed | not_removable"
        varchar email_subject
        datetime email_sent_at
        varchar email_message_id
        varchar email_preview_url
        varchar admin_note
        datetime created_at
        datetime updated_at
        datetime resolved_at
    }

    audit_logs {
        bigint id PK
        bigint user_id FK
        varchar action
        varchar entity
        bigint entity_id
        datetime created_at
    }
```
