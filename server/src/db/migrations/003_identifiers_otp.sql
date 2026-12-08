-- 003_identifiers_otp.sql
-- monitored_identifiers: phone numbers and emails the user wants to scan.
--   value_hash: HMAC-SHA256 fingerprint for deduplication without revealing the raw value.
--   value_encrypted: AES-256-GCM ciphertext (iv:tag:ciphertext) needed when scanning/emailing.
--   value_masked: display-safe value returned to the UI (e.g. +91 XXXXX XX001).
-- otp_codes: simulated OTP codes used to verify ownership of phone identifiers.

CREATE TABLE IF NOT EXISTS monitored_identifiers (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  type ENUM('phone', 'email') NOT NULL,
  value_hash CHAR(64) NOT NULL,
  value_encrypted VARCHAR(512) NOT NULL,
  value_masked VARCHAR(100) NOT NULL,
  is_verified TINYINT(1) NOT NULL DEFAULT 0,
  verified_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_identifiers_user_type_hash (user_id, type, value_hash),
  INDEX idx_identifiers_user (user_id),
  CONSTRAINT fk_identifiers_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS otp_codes (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  identifier_id BIGINT UNSIGNED NOT NULL,
  code_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  attempts TINYINT NOT NULL DEFAULT 0,
  used_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_otp_identifier
    FOREIGN KEY (identifier_id) REFERENCES monitored_identifiers(id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
