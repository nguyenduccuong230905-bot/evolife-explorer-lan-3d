-- Script khởi tạo Cơ sở dữ liệu cho EvoLife Explorer
-- Chạy script này trong phpMyAdmin hoặc HeidiSQL của Laragon

CREATE DATABASE IF NOT EXISTS `Evo_base` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `Evo_base`;

-- --------------------------------------------------------
-- 1. Bảng `users` (Danh sách người dùng và admin)
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `username` VARCHAR(50) NOT NULL UNIQUE,
  `email` VARCHAR(100) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('user', 'admin') DEFAULT 'user',
  `quiz_points` INT DEFAULT 0,
  `unlocked_vips` JSON,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Thêm một tài khoản admin mặc định (Mật khẩu cần được băm bằng bcrypt trên server trước khi insert, ở đây là mật khẩu mẫu tạm thời, admin/admin123)
-- INSERT INTO `users` (`username`, `email`, `password_hash`, `role`) VALUES ('admin', 'admin@evolife.com', '$2b$10$wT0vR/0Gk2G/....', 'admin');

-- --------------------------------------------------------
-- 2. Bảng `creatures` (Dữ liệu sinh vật)
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `creatures` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name_vn` VARCHAR(100) NOT NULL,
  `name_en` VARCHAR(100) NOT NULL,
  `scale_level` INT DEFAULT 3 COMMENT '1:Liên đại, 2:Kỷ, 3:Kỳ, 4:Thế, 5:Thời',
  `period_name` VARCHAR(50) NOT NULL COMMENT 'Tên kỳ tương ứng (VD: Cambrian, Jurassic)',
  `period_mya` VARCHAR(50) COMMENT 'Niên đại Mya (VD: 541 - 485.4)',
  `description` TEXT,
  `model_3d_url` VARCHAR(255) COMMENT 'Đường dẫn đến file 3D model .gltf/.glb',
  `image_url` VARCHAR(255) COMMENT 'Đường dẫn hình ảnh minh họa',
  `target_scale` FLOAT DEFAULT 4.0 COMMENT 'Độ lớn chuẩn hiển thị trên đảo (Auto-scaler)',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dữ liệu mẫu (Sample Data)
INSERT INTO `creatures` (`name_vn`, `name_en`, `scale_level`, `period_name`, `period_mya`, `description`) VALUES
('Bọ ba thùy', 'Trilobite', 3, 'Cambrian', '541', 'Động vật giáp xác cổ đại sống dưới đáy biển'),
('Khủng long bạo chúa', 'Tyrannosaurus Rex', 3, 'Cretaceous', '68 - 66', 'Loài khủng long ăn thịt khổng lồ');

-- --------------------------------------------------------
-- 3. Bảng `quiz_questions` (Kho câu hỏi trắc nghiệm)
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `quiz_questions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `creature_id` INT NOT NULL COMMENT 'ID của sinh vật, 777 cho Meat Cube, 0 cho kiến thức chung',
  `difficulty` ENUM('easy', 'medium', 'hard') NOT NULL DEFAULT 'medium',
  `question` TEXT NOT NULL,
  `explanation` TEXT,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_quiz_creature_diff` (`creature_id`, `difficulty`),
  INDEX `idx_quiz_difficulty` (`difficulty`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 4. Bảng `quiz_options` (Các lựa chọn cho câu hỏi)
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `quiz_options` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `question_id` INT NOT NULL,
  `option_text` VARCHAR(255) NOT NULL,
  `is_correct` BOOLEAN DEFAULT FALSE,
  INDEX `idx_options_question` (`question_id`),
  FOREIGN KEY (`question_id`) REFERENCES `quiz_questions`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
