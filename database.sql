-- Marathon Management System — MVP Schema
-- Import this file into your MySQL database before first run.

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ── users ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `users` (
  `id`            INT          NOT NULL AUTO_INCREMENT,
  `name`          VARCHAR(100) NOT NULL,
  `email`         VARCHAR(150) NOT NULL,
  `phone`         VARCHAR(20)  NOT NULL,
  `role`          ENUM('admin','student') NOT NULL DEFAULT 'student',
  `is_guest`      TINYINT(1)   NOT NULL DEFAULT 1,
  `password_hash` VARCHAR(255)     NULL DEFAULT NULL,
  `created_at`    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── marathons ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `marathons` (
  `id`            INT            NOT NULL AUTO_INCREMENT,
  `title`         VARCHAR(255)   NOT NULL,
  `lecturer_name` VARCHAR(100)   NOT NULL,
  `event_date`    DATE           NOT NULL,
  `start_time`    TIME           NOT NULL,
  `price`         DECIMAL(10,2)  NOT NULL DEFAULT 0.00,
  `format_type`   ENUM('physical','zoom') NOT NULL DEFAULT 'zoom',
  `location`      VARCHAR(255)       NULL DEFAULT NULL,
  `zoom_link`     VARCHAR(255)       NULL DEFAULT NULL,
  `max_capacity`  INT                NULL DEFAULT NULL COMMENT 'Enforced only for physical',
  `pdf_file_path` VARCHAR(255)       NULL DEFAULT NULL,
  `video_url`     VARCHAR(500)       NULL DEFAULT NULL COMMENT 'YouTube/Vimeo URL shown to approved registrants',
  `is_active`     TINYINT(1)     NOT NULL DEFAULT 1,
  `created_at`    TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── registrations ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `registrations` (
  `id`             INT  NOT NULL AUTO_INCREMENT,
  `marathon_id`    INT  NOT NULL,
  `user_id`        INT  NOT NULL,
  `payment_status` ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  `waitlist_status` TINYINT(1) NOT NULL DEFAULT 0 COMMENT '0=Active 1=Waitlisted',
  `created_at`     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_reg_marathon` FOREIGN KEY (`marathon_id`) REFERENCES `marathons` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_reg_user`     FOREIGN KEY (`user_id`)     REFERENCES `users`     (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Seed admin user ──────────────────────────────────────────
-- Default password: Admin1234  (change immediately after first login)
-- Hash generated with: password_hash('Admin1234', PASSWORD_BCRYPT)
INSERT INTO `users` (`name`, `email`, `phone`, `role`, `is_guest`, `password_hash`)
VALUES ('מנהל', 'admin@marathon.com', '0500000000', 'admin', 0,
        '$2y$10$ERqYDsQtYA58LQVLjFu7QetdUHbPkkuK..5RCugqZSQUmoslKT3na');

SET FOREIGN_KEY_CHECKS = 1;

-- ── Migration: add video_url to marathons (run on existing databases) ──
-- ALTER TABLE `marathons` ADD COLUMN `video_url` VARCHAR(500) NULL DEFAULT NULL COMMENT 'YouTube/Vimeo URL shown to approved registrants' AFTER `pdf_file_path`;
