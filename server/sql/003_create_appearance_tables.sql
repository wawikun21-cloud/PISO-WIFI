-- Appearance (branding, background, theme) managed by administrators.
-- Uploaded files live on disk (UPLOAD_DIR); these tables only hold metadata
-- and which file is used where. Deleting a media row never breaks a page: the
-- foreign keys fall back to NULL, which means "use the built-in default".

CREATE TABLE IF NOT EXISTS appearance_media (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  stored_name VARCHAR(40) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  purpose ENUM('logo','background')
    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  kind ENUM('image','video')
    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  mime_type VARCHAR(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  byte_size INT UNSIGNED NOT NULL,
  created_by BIGINT UNSIGNED DEFAULT NULL,
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_media_stored_name (stored_name),
  KEY idx_media_created (created_at),
  CONSTRAINT fk_media_admin FOREIGN KEY (created_by)
    REFERENCES admin_users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS branding_settings (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  site_name VARCHAR(60) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  logo_media_id BIGINT UNSIGNED DEFAULT NULL,
  updated_by BIGINT UNSIGNED DEFAULT NULL,
  updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_branding_single_row CHECK (id = 1),
  CONSTRAINT fk_branding_logo FOREIGN KEY (logo_media_id)
    REFERENCES appearance_media (id) ON DELETE SET NULL,
  CONSTRAINT fk_branding_admin FOREIGN KEY (updated_by)
    REFERENCES admin_users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS page_appearance (
  page ENUM('customer','admin')
    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL PRIMARY KEY,
  theme_mode ENUM('light','dark','system')
    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'system',
  accent_color CHAR(7) CHARACTER SET ascii COLLATE ascii_general_ci DEFAULT NULL,
  overlay_opacity TINYINT UNSIGNED NOT NULL DEFAULT 0,
  overlay_blur TINYINT UNSIGNED NOT NULL DEFAULT 0,
  background_desktop_media_id BIGINT UNSIGNED DEFAULT NULL,
  background_mobile_media_id BIGINT UNSIGNED DEFAULT NULL,
  updated_by BIGINT UNSIGNED DEFAULT NULL,
  updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_page_overlay_opacity CHECK (overlay_opacity <= 90),
  CONSTRAINT chk_page_overlay_blur CHECK (overlay_blur <= 24),
  CONSTRAINT fk_page_bg_desktop FOREIGN KEY (background_desktop_media_id)
    REFERENCES appearance_media (id) ON DELETE SET NULL,
  CONSTRAINT fk_page_bg_mobile FOREIGN KEY (background_mobile_media_id)
    REFERENCES appearance_media (id) ON DELETE SET NULL,
  CONSTRAINT fk_page_admin FOREIGN KEY (updated_by)
    REFERENCES admin_users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
