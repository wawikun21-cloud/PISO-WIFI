-- Coin slot purchases.
-- A coin purchase has no coupon, so wifi_sessions.coupon_id must be allowed to
-- be NULL. Existing rows and the UNIQUE key are unaffected (UNIQUE allows many
-- NULLs). Every reader of wifi_sessions looks sessions up by client_mac.
ALTER TABLE wifi_sessions MODIFY coupon_id BIGINT UNSIGNED NULL;

CREATE TABLE IF NOT EXISTS coin_transactions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  session_ref VARCHAR(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  wifi_session_id BIGINT UNSIGNED DEFAULT NULL,
  client_mac VARCHAR(17) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  client_ip VARCHAR(45) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  total_pesos INT UNSIGNED NOT NULL,
  total_seconds INT UNSIGNED NOT NULL,
  coins_1 INT UNSIGNED NOT NULL DEFAULT 0,
  coins_5 INT UNSIGNED NOT NULL DEFAULT 0,
  coins_10 INT UNSIGNED NOT NULL DEFAULT 0,
  coins_20 INT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_session_ref (session_ref),
  KEY idx_coin_tx_created (created_at),
  KEY idx_coin_tx_mac (client_mac),
  CONSTRAINT fk_coin_tx_session FOREIGN KEY (wifi_session_id)
    REFERENCES wifi_sessions (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
