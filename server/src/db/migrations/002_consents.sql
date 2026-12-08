-- 002_consents.sql
-- Records explicit user consent for a specific consent policy version.
-- Scans and removal requests are blocked unless the user has agreed to the current version.

CREATE TABLE IF NOT EXISTS consents (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  consent_version VARCHAR(20) NOT NULL,
  statement_text TEXT NOT NULL,
  agreed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_consents_user_version (user_id, consent_version),
  CONSTRAINT fk_consents_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
