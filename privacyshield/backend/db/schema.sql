-- Re-running this file resets all data, which is what we want for a demo.
DROP TABLE IF EXISTS removal_requests;
DROP TABLE IF EXISTS leaked_records;
DROP TABLE IF EXISTS breaches;

CREATE TABLE breaches (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    name          VARCHAR(100) NOT NULL,
    breach_date   DATE         NOT NULL,
    description   TEXT         NOT NULL,
    data_classes  VARCHAR(100) NOT NULL,
    severity      TINYINT      NOT NULL,
    contact_email VARCHAR(120) NOT NULL
) ENGINE=InnoDB;

-- Hashes are fixed-length hex, so CHAR + ascii keeps the indexes small.
CREATE TABLE leaked_records (
    id           INT AUTO_INCREMENT PRIMARY KEY,
    breach_id    INT NOT NULL,
    email_sha256 CHAR(64) CHARACTER SET ascii NULL,
    phone_sha256 CHAR(64) CHARACTER SET ascii NULL,
    pwd_sha1     CHAR(40) CHARACTER SET ascii NULL,
    FOREIGN KEY (breach_id) REFERENCES breaches(id),
    -- B-tree indexes also serve prefix searches: LIKE 'ABCDE%'
    INDEX idx_email (email_sha256),
    INDEX idx_phone (phone_sha256),
    INDEX idx_pwd (pwd_sha1)
) ENGINE=InnoDB;

-- Only the hash of the identifier is stored, never the raw email or phone.
CREATE TABLE removal_requests (
    id                CHAR(36) CHARACTER SET ascii PRIMARY KEY,
    breach_id         INT NOT NULL,
    identifier_sha256 CHAR(64) CHARACTER SET ascii NOT NULL,
    id_type           ENUM('email', 'phone') NOT NULL,
    created_at        DATETIME NOT NULL,
    FOREIGN KEY (breach_id) REFERENCES breaches(id)
) ENGINE=InnoDB;
