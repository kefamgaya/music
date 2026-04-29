<?php

declare(strict_types=1);

function auth_start_session(): void
{
    if (session_status() === PHP_SESSION_NONE) {
        $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
            || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
        session_set_cookie_params([
            'lifetime' => 0,
            'path' => '/',
            'domain' => '',
            'secure' => $isHttps,
            'httponly' => true,
            'samesite' => 'Lax',
        ]);
        session_start();
    }
}

function auth_db(): mysqli
{
    $host = getenv('DB_HOST') ?: '127.0.0.1';
    $db = getenv('DB_NAME') ?: 'local_bongo';
    $user = getenv('DB_USER') ?: 'myuser';
    $pass = getenv('DB_PASSWORD') ?: 'mypassword';
    $port = (int) (getenv('DB_PORT') ?: '3306');

    mysqli_report(MYSQLI_REPORT_OFF);
    $conn = @new mysqli($host, $user, $pass, $db, $port);
    if ($conn->connect_errno) {
        http_response_code(500);
        exit('Database connection failed: ' . $conn->connect_error);
    }

    $conn->set_charset('utf8mb4');
    return $conn;
}

function auth_redirect(string $path, array $params = []): never
{
    $query = $params ? ('?' . http_build_query($params)) : '';
    header('Location: ' . $path . $query);
    exit;
}

function auth_identity_parts(string $identity): array
{
    $identity = trim($identity);
    if ($identity === '') {
        return ['email' => null, 'phone' => null];
    }

    if (filter_var($identity, FILTER_VALIDATE_EMAIL)) {
        return ['email' => mb_strtolower($identity), 'phone' => null];
    }

    $digits = preg_replace('/\D+/', '', $identity);
    return ['email' => null, 'phone' => $digits !== '' ? $digits : null];
}

function auth_find_user(mysqli $db, string $identity): ?array
{
    $parts = auth_identity_parts($identity);
    if (!$parts['email'] && !$parts['phone']) {
        return null;
    }

    if ($parts['email']) {
        $sql = 'SELECT id, email, phone, password_hash, role, is_active FROM users WHERE email = ? LIMIT 1';
        $stmt = $db->prepare($sql);
        $stmt->bind_param('s', $parts['email']);
    } else {
        $sql = 'SELECT id, email, phone, password_hash, role, is_active FROM users WHERE phone = ? LIMIT 1';
        $stmt = $db->prepare($sql);
        $stmt->bind_param('s', $parts['phone']);
    }

    $stmt->execute();
    $result = $stmt->get_result();
    $row = $result->fetch_assoc();
    $stmt->close();

    return $row ?: null;
}

function auth_login_user(array $user): void
{
    auth_start_session();
    session_regenerate_id(true);
    $_SESSION['user_id'] = (int) $user['id'];
    $_SESSION['role'] = (string) $user['role'];
}

function auth_csrf_token(): string
{
    auth_start_session();
    if (empty($_SESSION['csrf_token']) || !is_string($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }

    return $_SESSION['csrf_token'];
}

function auth_csrf_input(): string
{
    return '<input type="hidden" name="csrf_token" value="' . htmlspecialchars(auth_csrf_token(), ENT_QUOTES, 'UTF-8') . '">';
}

function auth_require_csrf(string $fallbackPath): void
{
    auth_start_session();
    if (!auth_csrf_is_valid()) {
        auth_redirect($fallbackPath, ['status' => 'error', 'message' => 'Session expired. Try again.']);
    }
}

function auth_csrf_is_valid(): bool
{
    auth_start_session();
    $provided = (string) ($_POST['csrf_token'] ?? ($_SERVER['HTTP_X_CSRF_TOKEN'] ?? ''));
    $expected = (string) ($_SESSION['csrf_token'] ?? '');
    return $expected !== '' && $provided !== '' && hash_equals($expected, $provided);
}

function auth_request_wants_json(): bool
{
    $accept = strtolower((string) ($_SERVER['HTTP_ACCEPT'] ?? ''));
    $requestedWith = strtolower((string) ($_SERVER['HTTP_X_REQUESTED_WITH'] ?? ''));
    return $requestedWith === 'xmlhttprequest' || str_contains($accept, 'application/json');
}

function auth_require_role(mysqli $db, array $allowedRoles, string $fallbackPath = '/login-sign-in'): int
{
    auth_start_session();
    $uid = isset($_SESSION['user_id']) ? (int) $_SESSION['user_id'] : 0;
    if ($uid <= 0) {
        if (auth_request_wants_json()) {
            http_response_code(401);
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(['ok' => false, 'message' => 'Authentication required.'], JSON_UNESCAPED_SLASHES);
            exit;
        }
        auth_redirect($fallbackPath, ['status' => 'error', 'message' => 'Sign in to continue.']);
    }

    $stmt = $db->prepare('SELECT role, is_active FROM users WHERE id = ? LIMIT 1');
    $stmt->bind_param('i', $uid);
    $stmt->execute();
    $user = $stmt->get_result()->fetch_assoc();
    $stmt->close();

    $role = (string) ($user['role'] ?? '');
    if (!$user || (int) ($user['is_active'] ?? 0) !== 1 || !in_array($role, $allowedRoles, true)) {
        $_SESSION = [];
        if (auth_request_wants_json()) {
            http_response_code(403);
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(['ok' => false, 'message' => 'Access denied.'], JSON_UNESCAPED_SLASHES);
            exit;
        }
        auth_redirect($fallbackPath, ['status' => 'error', 'message' => 'Access denied.']);
    }

    $_SESSION['role'] = $role;
    return $uid;
}

function auth_create_artist_profile_if_needed(mysqli $db, int $userId, ?string $seedName = null): void
{
    $name = trim((string) $seedName);
    if ($name === '') {
        $name = 'New Artist';
    }

    $check = $db->prepare('SELECT id FROM artist_profiles WHERE user_id = ? LIMIT 1');
    $check->bind_param('i', $userId);
    $check->execute();
    $exists = $check->get_result()->fetch_assoc();
    $check->close();

    if ($exists) {
        return;
    }

    $insert = $db->prepare('INSERT INTO artist_profiles (user_id, stage_name, country) VALUES (?, ?, ?)');
    $country = 'Tanzania';
    $insert->bind_param('iss', $userId, $name, $country);
    $insert->execute();
    $insert->close();
}

function auth_generate_numeric_token(int $length = 6): string
{
    $token = '';
    for ($i = 0; $i < $length; $i++) {
        $token .= (string) random_int(0, 9);
    }
    return $token;
}
