-- 005_scans_findings.sql
-- scans: one scan run for a single verified monitored_identifier.
-- findings: snapshot of exposures discovered during a specific scan.
--   removable = 1 if source.contact_email was non-null at scan time.

CREATE TABLE IF NOT EXISTS scans (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  identifier_id BIGINT UNSIGNED NOT NULL,
  status ENUM('running', 'completed', 'partial', 'failed') NOT NULL DEFAULT 'running',
  error_message VARCHAR(255) NULL,
  started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  finished_at DATETIME NULL,
  INDEX idx_scans_user_started (user_id, started_at),
  CONSTRAINT fk_scans_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_scans_identifier
    FOREIGN KEY (identifier_id) REFERENCES monitored_identifiers(id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS findings (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  scan_id BIGINT UNSIGNED NOT NULL,
  identifier_id BIGINT UNSIGNED NOT NULL,
  source_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(200) NOT NULL,
  masked_snippet VARCHAR(255) NOT NULL,
  details_json JSON NULL,
  removable TINYINT(1) NOT NULL DEFAULT 0,
  detected_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_findings_scan_source_title (scan_id, source_id, title),
  INDEX idx_findings_scan (scan_id),
  CONSTRAINT fk_findings_scan
    FOREIGN KEY (scan_id) REFERENCES scans(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_findings_identifier
    FOREIGN KEY (identifier_id) REFERENCES monitored_identifiers(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_findings_source
    FOREIGN KEY (source_id) REFERENCES sources(id)
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
