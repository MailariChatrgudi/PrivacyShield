-- 006_removal_requests.sql
-- Tracks erasure-request emails authorised by the user for specific findings.
-- Each finding can have at most one removal request (UNIQUE finding_id).

CREATE TABLE IF NOT EXISTS removal_requests (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  finding_id BIGINT UNSIGNED NOT NULL,
  source_id BIGINT UNSIGNED NOT NULL,
  status ENUM('pending', 'removed', 'not_removable') NOT NULL DEFAULT 'pending',
  email_subject VARCHAR(200) NULL,
  email_sent_at DATETIME NULL,
  email_message_id VARCHAR(255) NULL,
  email_preview_url VARCHAR(500) NULL,
  admin_note VARCHAR(255) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  resolved_at DATETIME NULL,
  UNIQUE KEY uq_removal_finding (finding_id),
  INDEX idx_removal_user_status (user_id, status),
  CONSTRAINT fk_removal_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_removal_finding
    FOREIGN KEY (finding_id) REFERENCES findings(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_removal_source
    FOREIGN KEY (source_id) REFERENCES sources(id)
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
