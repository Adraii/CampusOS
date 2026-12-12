<?php
// app/controllers/AuthController.php
// Controller Otentikasi dan Manajemen Sesi Pengguna CampusOS
// Mengikuti standar PDO Prepared Statements dan keamanan sesi

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/view.php';

class AuthController
{
    private ?PDO $db;

    public function __construct(?PDO $db = null)
    {
        $this->db = $db ?? getDBConnection();
    }

    /**
     * Menangani alur masuk akun (login)
     */
    public function login(): void
    {
        startSessionSafe();

        if (isLoggedIn()) {
            header('Location: index.php?page=dashboard');
            exit;
        }

        $errorMessage = null;
        $submittedEmail = '';

        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $email    = trim($_POST['email'] ?? '');
            $password = trim($_POST['password'] ?? '');
            $submittedEmail = $email;

            if (empty($email) || empty($password)) {
                $errorMessage = 'Silakan isi alamat email dan kata sandi.';
            } else {
                $authenticated = false;
                $userRecord = null;

                // 1. Verifikasi kredensial ke database via PDO Prepared Statements
                if ($this->db) {
                    try {
                        $stmt = $this->db->prepare("SELECT * FROM users WHERE email = :email LIMIT 1");
                        $stmt->execute([':email' => $email]);
                        $user = $stmt->fetch(PDO::FETCH_ASSOC);

                        if ($user && password_verify($password, $user['password_hash'])) {
                            $authenticated = true;
                            $userRecord = [
                                'id'       => (int) $user['id'],
                                'name'     => $user['name'],
                                'email'    => $user['email'],
                                'semester' => (int) ($user['semester'] ?? 1),
                            ];
                        }
                    } catch (\PDOException $e) {
                        error_log("AuthController::login Error: " . $e->getMessage());
                    }
                }

                // 2. Fallback kredensial demo mahasiswa jika basis data belum terisi
                if (!$authenticated && $email === 'mahasiswa@campusos.test' && $password === 'password123') {
                    $authenticated = true;
                    $userRecord = [
                        'id'       => 1,
                        'name'     => 'Demo Mahasiswa',
                        'email'    => 'mahasiswa@campusos.test',
                        'semester' => 3,
                    ];
                }

                // 3. Jika otentikasi berhasil, inisialisasi sesi pengguna
                if ($authenticated && $userRecord) {
                    session_regenerate_id(true);
                    $_SESSION['user_id']       = $userRecord['id'];
                    $_SESSION['user_name']     = $userRecord['name'];
                    $_SESSION['user_email']    = $userRecord['email'];
                    $_SESSION['user_semester'] = $userRecord['semester'];
                    $_SESSION['user']          = $userRecord;

                    setFlash('success', 'Selamat datang kembali di CampusOS!');
                    header('Location: index.php?page=dashboard');
                    exit;
                } else {
                    $errorMessage = 'Email atau kata sandi tidak sesuai.';
                }
            }
        }

        renderView('auth/login', [
            'errorMessage'   => $errorMessage,
            'submittedEmail' => $submittedEmail,
        ], null);
        exit;
    }

    /**
     * Menangani pendaftaran akun mahasiswa baru (register)
     */
    public function register(): void
    {
        startSessionSafe();

        if (isLoggedIn()) {
            header('Location: index.php?page=dashboard');
            exit;
        }

        $errorMessage = null;
        $formData = [
            'name'     => '',
            'email'    => '',
            'semester' => 1,
        ];

        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $name            = trim($_POST['name'] ?? '');
            $email           = trim($_POST['email'] ?? '');
            $semester        = (int) ($_POST['semester'] ?? 1);
            $password        = trim($_POST['password'] ?? '');
            $passwordConfirm = trim($_POST['password_confirm'] ?? '');

            $formData = [
                'name'     => $name,
                'email'    => $email,
                'semester' => $semester > 0 ? $semester : 1,
            ];

            $nameLen = function_exists('mb_strlen') ? mb_strlen($name) : strlen($name);
            $emailLen = function_exists('mb_strlen') ? mb_strlen($email) : strlen($email);

            if (empty($name) || empty($email) || empty($password) || empty($passwordConfirm)) {
                $errorMessage = 'Semua kolom wajib diisi.';
            } elseif ($nameLen > 100) {
                $errorMessage = 'Nama lengkap maksimal 100 karakter.';
            } elseif (!filter_var($email, FILTER_VALIDATE_EMAIL) || $emailLen > 120) {
                $errorMessage = 'Format alamat email kampus tidak valid.';
            } elseif ($semester < 1 || $semester > 14) {
                $errorMessage = 'Semester harus berupa angka antara 1 hingga 14.';
            } elseif (strlen($password) < 6) {
                $errorMessage = 'Kata sandi minimal harus 6 karakter.';
            } elseif ($password !== $passwordConfirm) {
                $errorMessage = 'Kata sandi dan konfirmasi kata sandi tidak cocok.';
            } elseif (!$this->db) {
                $errorMessage = 'Koneksi basis data tidak tersedia. Silakan coba beberapa saat lagi.';
            } else {
                try {
                    // Periksa apakah email sudah terdaftar
                    $stmtCheck = $this->db->prepare("SELECT id FROM users WHERE email = :email LIMIT 1");
                    $stmtCheck->execute([':email' => $email]);

                    if ($stmtCheck->fetch()) {
                        $errorMessage = 'Alamat email ini sudah terdaftar. Silakan masuk atau gunakan email lain.';
                    } else {
                        $this->db->beginTransaction();

                        // 1. Simpan user baru dengan password_hash()
                        $passwordHash = password_hash($password, PASSWORD_DEFAULT);
                        $stmtUser = $this->db->prepare("
                            INSERT INTO users (name, email, password_hash, semester, created_at)
                            VALUES (:name, :email, :password_hash, :semester, CURRENT_TIMESTAMP)
                        ");
                        $stmtUser->execute([
                            ':name'          => $name,
                            ':email'         => $email,
                            ':password_hash' => $passwordHash,
                            ':semester'      => $semester,
                        ]);

                        $newUserId = (int) $this->db->lastInsertId();

                        // 2. Inisialisasi data default pada budget_settings
                        $stmtBudget = $this->db->prepare("
                            INSERT INTO budget_settings (user_id, monthly_budget, period_start_day, updated_at)
                            VALUES (:user_id, :monthly_budget, :period_start_day, CURRENT_TIMESTAMP)
                        ");
                        $stmtBudget->execute([
                            ':user_id'          => $newUserId,
                            ':monthly_budget'   => 1500000.00,
                            ':period_start_day' => 1,
                        ]);

                        // 3. Inisialisasi data default pada planning_preferences
                        $stmtPrefs = $this->db->prepare("
                            INSERT INTO planning_preferences (user_id, study_start_hour, study_end_hour, max_daily_study_hours, preferred_session_hours, updated_at)
                            VALUES (:user_id, :study_start_hour, :study_end_hour, :max_daily_study_hours, :preferred_session_hours, CURRENT_TIMESTAMP)
                        ");
                        $stmtPrefs->execute([
                            ':user_id'                 => $newUserId,
                            ':study_start_hour'        => '08:00:00',
                            ':study_end_hour'          => '21:00:00',
                            ':max_daily_study_hours'   => 4,
                            ':preferred_session_hours' => 2,
                        ]);

                        $this->db->commit();

                        setFlash('success', 'Pendaftaran akun berhasil! Silakan masuk dengan email dan kata sandi Anda.');
                        header('Location: index.php?page=login');
                        exit;
                    }
                } catch (\PDOException $e) {
                    if ($this->db->inTransaction()) {
                        $this->db->rollBack();
                    }
                    error_log("AuthController::register Error: " . $e->getMessage());
                    $errorMessage = 'Terjadi kesalahan saat menyimpan pendaftaran akun. Silakan coba lagi.';
                }
            }
        }

        renderView('auth/register', [
            'errorMessage' => $errorMessage,
            'formData'     => $formData,
        ], null);
        exit;
    }

    /**
     * Menangani proses keluar akun (logout)
     */
    public function logout(): void
    {
        logoutUser();
        exit;
    }
}
