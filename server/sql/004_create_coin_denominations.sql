CREATE TABLE IF NOT EXISTS coin_denominations (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  value_cents INT UNSIGNED NOT NULL,
  value_pesos DECIMAL(10,2) GENERATED ALWAYS AS (value_cents / 100) STORED,
  duration_seconds INT UNSIGNED NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_value (value_cents),
  KEY idx_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insert default PisoWiFi rate card
INSERT INTO coin_denominations (value_cents, duration_seconds, is_active) VALUES
  (100, 600, TRUE),     -- ₱1   = 10 minutes
  (500, 3600, TRUE),    -- ₱5   = 1 hour
  (1000, 7200, TRUE),   -- ₱10  = 2 hours
  (2000, 18000, TRUE)   -- ₱20  = 5 hours
ON DUPLICATE KEY UPDATE
  duration_seconds = VALUES(duration_seconds),
  is_active = VALUES(is_active),
  updated_at = CURRENT_TIMESTAMP;