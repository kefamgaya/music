<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    auth_redirect('/login-sign-in');
}
auth_require_csrf('/login-sign-in');

$identity = trim((string) ($_POST['identity'] ?? ''));
$password = (string) ($_POST['password'] ?? '');

if ($identity === '' || $password === '') {
    auth_redirect('/login-sign-in', ['status' => 'error', 'message' => 'Provide identity and password.']);
}

$db = auth_db();
$user = auth_find_user($db, $identity);

if (!$user || (int) $user['is_active'] !== 1 || !password_verify($password, (string) $user['password_hash'])) {
    auth_redirect('/login-sign-in', ['status' => 'error', 'message' => 'Invalid login credentials.']);
}

auth_login_user($user);

$update = $db->prepare('UPDATE users SET last_login_at = NOW() WHERE id = ?');
$uid = (int) $user['id'];
$update->bind_param('i', $uid);
$update->execute();
$update->close();
$db->close();

if (($user['role'] ?? '') === 'admin') {
    auth_redirect('/admin-dashboard', ['status' => 'success', 'message' => 'Welcome back, admin.']);
}

if (($user['role'] ?? '') === 'artist') {
    auth_redirect('/artist-dashboard', ['status' => 'success', 'message' => 'Welcome back.']);
}

auth_redirect('/', ['status' => 'success', 'message' => 'Logged in successfully.']);
