<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

auth_start_session();
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    auth_redirect('/login-sign-in', ['status' => 'error', 'message' => 'Use the logout button to sign out.']);
}
auth_require_csrf('/login-sign-in');
$_SESSION = [];

if (ini_get('session.use_cookies')) {
    $params = session_get_cookie_params();
    setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], $params['secure'], $params['httponly']);
}

session_destroy();

auth_redirect('/login-sign-in', ['status' => 'success', 'message' => 'Logged out successfully.']);
