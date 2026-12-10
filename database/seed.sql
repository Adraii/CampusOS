-- ========================================================
-- CampusOS — Database Seed Data (Demo Environment)
-- Akun Mahasiswa Demo:
-- Email    : mahasiswa@campusos.test
-- Password : password123
-- ========================================================

SET FOREIGN_KEY_CHECKS = 0;

-- Bersihkan data lama dari tabel anak ke tabel induk agar aman dari error #1701
DELETE FROM `transactions`;
DELETE FROM `tasks`;
DELETE FROM `events`;
DELETE FROM `class_schedules`;
DELETE FROM `courses`;
DELETE FROM `planning_preferences`;
DELETE FROM `budget_settings`;
DELETE FROM `users`;

-- Reset AUTO_INCREMENT = 1 untuk setiap tabel
ALTER TABLE `transactions` AUTO_INCREMENT = 1;
ALTER TABLE `tasks` AUTO_INCREMENT = 1;
ALTER TABLE `events` AUTO_INCREMENT = 1;
ALTER TABLE `class_schedules` AUTO_INCREMENT = 1;
ALTER TABLE `courses` AUTO_INCREMENT = 1;
ALTER TABLE `planning_preferences` AUTO_INCREMENT = 1;
ALTER TABLE `budget_settings` AUTO_INCREMENT = 1;
ALTER TABLE `users` AUTO_INCREMENT = 1;

-- --------------------------------------------------------
-- 1. Seeding Data User Demo
-- Hash bcrypt di bawah ini untuk teks sandi: password123
-- --------------------------------------------------------
INSERT INTO `users` (`id`, `name`, `email`, `password_hash`, `semester`, `created_at`)
VALUES (
    1,
    'Demo Mahasiswa',
    'mahasiswa@campusos.test',
    '$2y$10$7q5Qe06Z3y0kE2l8fFhHleP3K3jT7/X8xG5oD6dE8jQ8bN4aB9Z1y',
    3,
    NOW()
);

-- --------------------------------------------------------
-- 2. Seeding Courses (6 Mata Kuliah Teknik Informatika - 20 SKS)
-- --------------------------------------------------------
INSERT INTO `courses` (`id`, `user_id`, `course_code`, `course_name`, `lecturer`, `credits`, `color_hex`, `created_at`) VALUES
(1, 1, 'IF301', 'Pemrograman Web Lanjut', 'Vera Irma Delianti, M.Pd.T.', 4, '#2563EB', NOW()),
(2, 1, 'IF302', 'Sistem Basis Data', 'Ahmad Fauzi, M.Kom.', 4, '#10B981', NOW()),
(3, 1, 'IF303', 'Sistem Operasi', 'Budi Santoso, M.T.', 3, '#F59E0B', NOW()),
(4, 1, 'IF304', 'Jaringan Komputer', 'Rina Kartika, M.Cs.', 3, '#06B6D4', NOW()),
(5, 1, 'IF305', 'Rekayasa Perangkat Lunak', 'Dr. Hendra Wijaya, M.Kom.', 3, '#8B5CF6', NOW()),
(6, 1, 'IF306', 'Kecerdasan Buatan', 'Siti Rahmawati, S.Kom., M.Cs.', 3, '#EC4899', NOW());

-- --------------------------------------------------------
-- 3. Seeding Class Schedules (Jadwal Mingguan Tetap Senin - Jumat)
-- Catatan: Rabu & Jumat siang (13:00-17:00) sengaja disisakan kosong
-- untuk simulasi Smart Planner & pengujian deteksi bentrok (ConflictService)
-- --------------------------------------------------------
INSERT INTO `class_schedules` (`id`, `user_id`, `course_id`, `day_of_week`, `start_time`, `end_time`, `room`) VALUES
(1, 1, 1, 1, '08:00:00', '10:30:00', 'Lab Komputer 2'),     -- Senin: Pemrograman Web Lanjut
(2, 1, 2, 1, '13:00:00', '15:30:00', 'Lab Database 1'),     -- Senin: Sistem Basis Data
(3, 1, 3, 2, '08:00:00', '10:30:00', 'Ruang Teori 301'),    -- Selasa: Sistem Operasi
(4, 1, 4, 2, '13:30:00', '16:00:00', 'Lab Jaringan 1'),     -- Selasa: Jaringan Komputer
(5, 1, 5, 3, '09:00:00', '11:30:00', 'Ruang Teori 204'),    -- Rabu: Rekayasa Perangkat Lunak (Siang kosong)
(6, 1, 6, 4, '08:00:00', '10:30:00', 'Lab AI & Riset'),     -- Kamis: Kecerdasan Buatan
(7, 1, 2, 4, '13:00:00', '14:40:00', 'Lab Database 2'),     -- Kamis: Praktikum Sistem Basis Data
(8, 1, 1, 5, '08:00:00', '09:40:00', 'Lab Komputer 1');     -- Jumat: Praktikum Pemrograman Web (Siang kosong)

-- --------------------------------------------------------
-- 4. Seeding Events (5 Agenda Kampus & Organisasi Bulan Berjalan)
-- Kategori valid schema.sql: 'personal', 'organization', 'study_session', 'exam'
-- Tanggal dinamis dalam bulan berjalan agar selalu tampil di Kalender
-- --------------------------------------------------------
INSERT INTO `events` (`id`, `user_id`, `title`, `category`, `event_date`, `start_time`, `end_time`, `location`, `notes`, `created_at`) VALUES
(1, 1, 'Rapat Kerja Himpunan Mahasiswa IF', 'organization', CURDATE(), '16:30:00', '18:30:00', 'Gedung Student Center Lt. 2', 'Pembahasan proker divisi teknologi dan persiapan workshop web.', NOW()),
(2, 1, 'Asistensi Praktikum Sistem Basis Data', 'study_session', DATE_ADD(CAST(DATE_FORMAT(CURDATE(), '%Y-%m-01') AS DATE), INTERVAL 6 DAY), '16:15:00', '17:45:00', 'Lab Database 1', 'Review query SQL JOIN, indexing, dan optimasi normalisasi 3NF.', NOW()),
(3, 1, 'Seminar Teknologi AI & Cloud Computing', 'personal', DATE_ADD(CAST(DATE_FORMAT(CURDATE(), '%Y-%m-01') AS DATE), INTERVAL 12 DAY), '18:30:00', '20:30:00', 'Auditorium Fakultas Teknik', 'Kuliah tamu praktisi industri tentang arsitektur cloud modern.', NOW()),
(4, 1, 'Kuis Tengah Semester Jaringan Komputer', 'exam', DATE_ADD(CAST(DATE_FORMAT(CURDATE(), '%Y-%m-01') AS DATE), INTERVAL 18 DAY), '16:15:00', '17:45:00', 'Ruang Teori 302', 'Materi subnetting VLSM, routing statis, dan protokol TCP/IP.', NOW()),
(5, 1, 'Belajar Kelompok Proyek RPL & Web', 'study_session', DATE_ADD(CAST(DATE_FORMAT(CURDATE(), '%Y-%m-01') AS DATE), INTERVAL 23 DAY), '19:00:00', '21:00:00', 'Perpustakaan Pusat Lt. 3', 'Finalisasi diagram UML Use Case dan pengujian integrasi modul.', NOW());

-- --------------------------------------------------------
-- 5. Seeding Tasks (8 Tugas Kuliah dengan Tenggat Dinamis)
-- Status valid schema.sql: 'pending', 'in_progress', 'done'
-- --------------------------------------------------------
INSERT INTO `tasks` (`id`, `user_id`, `course_id`, `title`, `description`, `deadline_date`, `deadline_time`, `estimated_hours`, `priority`, `status`, `created_at`) VALUES
(1, 1, 1, 'Integrasi MVC & Export CSV Keuangan CampusOS', 'Implementasi controller MVC, PDO prepared statements, dan ekspor CSV UTF-8 BOM.', DATE_ADD(CURDATE(), INTERVAL 1 DAY), '23:59:00', 4.0, 'high', 'in_progress', NOW()),
(2, 1, 2, 'Laporan Praktikum Normalisasi 3NF & Indexing', 'Analisis anomali relasional dan optimasi indeks B-Tree pada tabel transaksi.', DATE_ADD(CURDATE(), INTERVAL 2 DAY), '23:59:00', 3.0, 'high', 'pending', NOW()),
(3, 1, 3, 'Simulasi Penjadwalan CPU Round-Robin', 'Membuat program simulasi antrean proses dengan time quantum dinamis.', DATE_ADD(CURDATE(), INTERVAL 3 DAY), '18:00:00', 3.5, 'medium', 'in_progress', NOW()),
(4, 1, 4, 'Konfigurasi Subnetting VLSM & Routing OSPF', 'Perancangan topologi jaringan multi-gedung menggunakan Packet Tracer.', DATE_ADD(CURDATE(), INTERVAL 4 DAY), '23:59:00', 2.5, 'high', 'pending', NOW()),
(5, 1, 5, 'Penyusunan Dokumen SRS & Diagram UML', 'Dokumentasi kebutuhan fungsional, non-fungsional, dan sequence diagram.', DATE_ADD(CURDATE(), INTERVAL 6 DAY), '23:59:00', 4.0, 'medium', 'pending', NOW()),
(6, 1, 6, 'Implementasi Algoritma A* Search & Heuristik', 'Menyelesaikan pencarian rute terpendek pada peta grid dengan Python.', DATE_ADD(CURDATE(), INTERVAL 9 DAY), '23:59:00', 5.0, 'low', 'pending', NOW()),
(7, 1, 1, 'Slicing Antarmuka Bento Grid CSS Tokens', 'Menerapkan desain high-contrast dark mode dan komponen responsif.', DATE_SUB(CURDATE(), INTERVAL 2 DAY), '23:59:00', 3.0, 'medium', 'done', NOW()),
(8, 1, 2, 'Desain ERD & Relasi Foreign Key CampusOS', 'Merancang skema 8 tabel relasional dengan integritas referensial InnoDB.', DATE_SUB(CURDATE(), INTERVAL 4 DAY), '23:59:00', 2.0, 'high', 'done', NOW());

-- --------------------------------------------------------
-- 6. Seeding Budget Settings (Target Anggaran Rp 1.500.000/bulan)
-- --------------------------------------------------------
INSERT INTO `budget_settings` (`id`, `user_id`, `monthly_budget`, `period_start_day`, `updated_at`)
VALUES (1, 1, 1500000.00, 1, NOW());

-- --------------------------------------------------------
-- 7. Seeding Planning Preferences (Preferensi Smart Planner)
-- --------------------------------------------------------
INSERT INTO `planning_preferences` (`id`, `user_id`, `study_start_hour`, `study_end_hour`, `max_daily_study_hours`, `preferred_session_hours`, `updated_at`)
VALUES (1, 1, '08:00:00', '21:00:00', 4, 2, NOW());

-- --------------------------------------------------------
-- 8. Seeding Transactions (12 Transaksi Realistis Bulan Berjalan)
-- Menggunakan GREATEST(awal bulan, DATE_SUB) agar tetap berada di bulan berjalan
-- --------------------------------------------------------
INSERT INTO `transactions` (`id`, `user_id`, `type`, `category`, `amount`, `transaction_date`, `description`, `created_at`) VALUES
(1, 1, 'income', 'Uang Saku', 1500000.00, CAST(DATE_FORMAT(CURDATE(), '%Y-%m-01') AS DATE), 'Transfer uang saku bulanan dari orang tua', NOW()),
(2, 1, 'income', 'Beasiswa / Asisten', 450000.00, GREATEST(CAST(DATE_FORMAT(CURDATE(), '%Y-%m-01') AS DATE), DATE_SUB(CURDATE(), INTERVAL 5 DAY)), 'Honor asisten praktikum Sistem Basis Data', NOW()),
(3, 1, 'expense', 'Kost & Listrik', 250000.00, GREATEST(CAST(DATE_FORMAT(CURDATE(), '%Y-%m-01') AS DATE), DATE_SUB(CURDATE(), INTERVAL 9 DAY)), 'Patungan token listrik dan WiFi bulanan kost', NOW()),
(4, 1, 'expense', 'Internet & Pulsa', 100000.00, GREATEST(CAST(DATE_FORMAT(CURDATE(), '%Y-%m-01') AS DATE), DATE_SUB(CURDATE(), INTERVAL 8 DAY)), 'Paket kuota data internet 50GB untuk kuliah & proyek', NOW()),
(5, 1, 'expense', 'Pendidikan', 95000.00, GREATEST(CAST(DATE_FORMAT(CURDATE(), '%Y-%m-01') AS DATE), DATE_SUB(CURDATE(), INTERVAL 7 DAY)), 'Buku referensi Rekayasa Perangkat Lunak & Algoritma', NOW()),
(6, 1, 'expense', 'Makanan & Minuman', 35000.00, GREATEST(CAST(DATE_FORMAT(CURDATE(), '%Y-%m-01') AS DATE), DATE_SUB(CURDATE(), INTERVAL 6 DAY)), 'Makan siang kantin teknik & es jeruk', NOW()),
(7, 1, 'expense', 'Transportasi', 30000.00, GREATEST(CAST(DATE_FORMAT(CURDATE(), '%Y-%m-01') AS DATE), DATE_SUB(CURDATE(), INTERVAL 5 DAY)), 'Isi bensin motor mingguan berangkat kuliah', NOW()),
(8, 1, 'expense', 'Pendidikan', 25000.00, GREATEST(CAST(DATE_FORMAT(CURDATE(), '%Y-%m-01') AS DATE), DATE_SUB(CURDATE(), INTERVAL 4 DAY)), 'Print dan jilid laporan praktikum Basis Data', NOW()),
(9, 1, 'expense', 'Makanan & Minuman', 48000.00, GREATEST(CAST(DATE_FORMAT(CURDATE(), '%Y-%m-01') AS DATE), DATE_SUB(CURDATE(), INTERVAL 3 DAY)), 'Kopi susu dan snack kerja kelompok Smart Planner', NOW()),
(10, 1, 'expense', 'Transportasi', 22000.00, GREATEST(CAST(DATE_FORMAT(CURDATE(), '%Y-%m-01') AS DATE), DATE_SUB(CURDATE(), INTERVAL 2 DAY)), 'Parkir kampus dan ojek online saat hujan', NOW()),
(11, 1, 'expense', 'Hiburan & Santai', 45000.00, GREATEST(CAST(DATE_FORMAT(CURDATE(), '%Y-%m-01') AS DATE), DATE_SUB(CURDATE(), INTERVAL 1 DAY)), 'Nonton bioskop akhir pekan bersama teman', NOW()),
(12, 1, 'expense', 'Makanan & Minuman', 35000.00, CURDATE(), 'Makan malam ayam geprek dekat kos', NOW());

SET FOREIGN_KEY_CHECKS = 1;
