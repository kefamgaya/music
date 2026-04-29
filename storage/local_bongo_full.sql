-- Local Bongo full database install for phpMyAdmin / MySQL
-- Import this file in phpMyAdmin, then update the default passwords immediately.

CREATE DATABASE IF NOT EXISTS `local_bongo`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `local_bongo`;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `email` VARCHAR(191) NULL,
  `phone` VARCHAR(32) NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` VARCHAR(32) NOT NULL DEFAULT 'artist',
  `display_name` VARCHAR(191) NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `last_login_at` DATETIME NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`),
  UNIQUE KEY `uq_users_phone` (`phone`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `artist_profiles` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `stage_name` VARCHAR(191) NOT NULL,
  `bio` TEXT NULL,
  `genre_summary` VARCHAR(255) NULL,
  `country` VARCHAR(100) NOT NULL DEFAULT 'Tanzania',
  `profile_image_path` VARCHAR(255) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_artist_profiles_user` (`user_id`),
  CONSTRAINT `fk_artist_profiles_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `genres` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `slug` VARCHAR(120) NOT NULL,
  `description` TEXT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_genres_name` (`name`),
  UNIQUE KEY `uq_genres_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `tracks` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `artist_id` INT UNSIGNED NOT NULL,
  `title` VARCHAR(191) NOT NULL,
  `slug` VARCHAR(191) NOT NULL,
  `description` TEXT NULL,
  `audio_path` VARCHAR(255) NOT NULL,
  `cover_image_path` VARCHAR(255) NULL,
  `file_size_bytes` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `release_date` DATE NULL,
  `status` VARCHAR(32) NOT NULL DEFAULT 'draft',
  `visibility` VARCHAR(32) NOT NULL DEFAULT 'public',
  `review_notes` TEXT NULL,
  `reviewed_by` INT UNSIGNED NULL,
  `reviewed_at` DATETIME NULL,
  `download_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `stream_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `like_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_tracks_artist_slug` (`artist_id`, `slug`),
  CONSTRAINT `fk_tracks_artist` FOREIGN KEY (`artist_id`) REFERENCES `artist_profiles` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_tracks_reviewed_by` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `track_genres` (
  `track_id` INT UNSIGNED NOT NULL,
  `genre_id` INT UNSIGNED NOT NULL,
  PRIMARY KEY (`track_id`, `genre_id`),
  CONSTRAINT `fk_track_genres_track` FOREIGN KEY (`track_id`) REFERENCES `tracks` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_track_genres_genre` FOREIGN KEY (`genre_id`) REFERENCES `genres` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `likes` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `track_id` INT UNSIGNED NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_likes_user_track` (`user_id`, `track_id`),
  CONSTRAINT `fk_likes_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_likes_track` FOREIGN KEY (`track_id`) REFERENCES `tracks` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `stream_events` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `track_id` INT UNSIGNED NOT NULL,
  `user_id` INT UNSIGNED NULL,
  `session_id` VARCHAR(128) NULL,
  `user_agent` VARCHAR(255) NULL,
  `played_seconds` INT UNSIGNED NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_stream_events_track` (`track_id`),
  CONSTRAINT `fk_stream_events_track` FOREIGN KEY (`track_id`) REFERENCES `tracks` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_stream_events_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `download_events` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `track_id` INT UNSIGNED NOT NULL,
  `user_id` INT UNSIGNED NULL,
  `session_id` VARCHAR(128) NULL,
  `user_agent` VARCHAR(255) NULL,
  `delivered_bytes` BIGINT UNSIGNED NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_download_events_track` (`track_id`),
  CONSTRAINT `fk_download_events_track` FOREIGN KEY (`track_id`) REFERENCES `tracks` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_download_events_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `password_reset_tokens` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `token_hash` VARCHAR(255) NOT NULL,
  `expires_at` DATETIME NOT NULL,
  `used_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_password_reset_tokens_user` (`user_id`),
  CONSTRAINT `fk_password_reset_tokens_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `admin_actions` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `admin_user_id` INT UNSIGNED NOT NULL,
  `target_type` VARCHAR(64) NOT NULL,
  `target_id` INT UNSIGNED NOT NULL,
  `action` VARCHAR(64) NOT NULL,
  `metadata` JSON NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_admin_actions_admin_user` (`admin_user_id`),
  CONSTRAINT `fk_admin_actions_admin_user` FOREIGN KEY (`admin_user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;

-- Initial accounts.
-- Admin login: admin@localbongo.test / ChangeMeAdmin123!
-- Artist login: artist@localbongo.test / ChangeMeArtist123!
-- Change these passwords immediately after first login.

INSERT INTO `users` (`email`, `phone`, `password_hash`, `role`, `display_name`, `is_active`)
VALUES
  ('admin@localbongo.test', NULL, '$2y$12$BbGhVWGJzZXs1Q69zfcQw.5MnEHhRb43/XDnKCoNcxEE3qSqQx1ay', 'admin', 'Local Bongo Admin', 1),
  ('artist@localbongo.test', '255700000001', '$2y$12$B0yZ45eN1NtP1zlsL9DQLOE74uWOfTPsCA.EiP.lIq9bv8b8sQmm6', 'artist', 'Demo Artist', 1)
ON DUPLICATE KEY UPDATE
  `display_name` = VALUES(`display_name`),
  `role` = VALUES(`role`),
  `is_active` = VALUES(`is_active`);

INSERT INTO `genres` (`name`, `slug`, `description`, `is_active`)
VALUES
  ('Bongo Flava', 'bongo-flava', 'Tanzanian popular music rooted in local rhythm and melody.', 1),
  ('Singeli', 'singeli', 'Fast, high-energy Tanzanian electronic street sound.', 1),
  ('Afrobeat', 'afrobeat', 'Pan-African groove, percussion, and melody.', 1)
ON DUPLICATE KEY UPDATE
  `description` = VALUES(`description`),
  `is_active` = VALUES(`is_active`);

INSERT INTO `artist_profiles` (`user_id`, `stage_name`, `bio`, `genre_summary`, `country`)
SELECT `id`, 'Demo Artist', 'Sample artist profile for testing uploads, reviews, streams, and downloads.', 'Bongo Flava', 'Tanzania'
FROM `users`
WHERE `email` = 'artist@localbongo.test'
ON DUPLICATE KEY UPDATE
  `stage_name` = VALUES(`stage_name`),
  `bio` = VALUES(`bio`),
  `genre_summary` = VALUES(`genre_summary`),
  `country` = VALUES(`country`);

-- Seed track points to an MP3 expected in storage/audio.
-- If this file is missing on your server, upload a track through the artist dashboard instead.
INSERT INTO `tracks` (`artist_id`, `title`, `slug`, `description`, `audio_path`, `cover_image_path`, `file_size_bytes`, `release_date`, `status`, `visibility`, `download_count`, `stream_count`, `like_count`)
SELECT `ap`.`id`, 'Local Bongo Test Track', 'local-bongo-test-track', 'Seed track for verifying playback and downloads.', 'audio/20260401154120_2919c62368e5b6b0.mp3', NULL, 0, CURRENT_DATE, 'published', 'public', 0, 0, 0
FROM `artist_profiles` `ap`
JOIN `users` `u` ON `u`.`id` = `ap`.`user_id`
WHERE `u`.`email` = 'artist@localbongo.test'
ON DUPLICATE KEY UPDATE
  `title` = VALUES(`title`),
  `description` = VALUES(`description`),
  `audio_path` = VALUES(`audio_path`),
  `status` = VALUES(`status`),
  `visibility` = VALUES(`visibility`);

INSERT INTO `track_genres` (`track_id`, `genre_id`)
SELECT `t`.`id`, `g`.`id`
FROM `tracks` `t`
JOIN `artist_profiles` `ap` ON `ap`.`id` = `t`.`artist_id`
JOIN `users` `u` ON `u`.`id` = `ap`.`user_id`
JOIN `genres` `g` ON `g`.`slug` = 'bongo-flava'
WHERE `u`.`email` = 'artist@localbongo.test'
  AND `t`.`slug` = 'local-bongo-test-track'
ON DUPLICATE KEY UPDATE
  `genre_id` = VALUES(`genre_id`);
