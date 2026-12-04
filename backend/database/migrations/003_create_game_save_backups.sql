CREATE TABLE IF NOT EXISTS game_save_backups (
 id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
 game_save_id BIGINT UNSIGNED NOT NULL,
 schema_version INT UNSIGNED NOT NULL,
 revision BIGINT UNSIGNED NOT NULL,
 server_version BIGINT UNSIGNED NOT NULL,
 snapshot JSON NOT NULL,
 created_at DATETIME(3) NOT NULL DEFAULT (UTC_TIMESTAMP(3)),
 FOREIGN KEY (game_save_id) REFERENCES game_saves(id),
 INDEX save_versions (game_save_id, server_version)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
