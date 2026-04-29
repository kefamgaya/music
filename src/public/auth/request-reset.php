<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    auth_redirect('/reset-password');
}
auth_require_csrf('/reset-password');

$identity = trim((string) ($_POST['identity'] ?? ''));
if ($identity === '') {
    auth_redirect('/reset-password', ['status' => 'error', 'message' => 'Enter your email or phone.']);
}

$db = auth_db();
$user = auth_find_user($db, $identity);
auth_start_session();
unset($_SESSION['password_reset_user_id'], $_SESSION['password_reset_prototype_code']);

if (!$user) {
    auth_redirect('/reset-password', ['status' => 'success', 'message' => 'If your account exists, a reset code was generated.']);
}

$delete = $db->prepare('DELETE FROM password_reset_tokens WHERE user_id = ?');
$uid = (int) $user['id'];
$delete->bind_param('i', $uid);
$delete->execute();
$delete->close();

$token = auth_generate_numeric_token(6);
$tokenHash = password_hash($token, PASSWORD_DEFAULT);

$insert = $db->prepare('INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 15 MINUTE))');
$insert->bind_param('is', $uid, $tokenHash);
$insert->execute();
$insert->close();
$db->close();

$_SESSION['password_reset_user_id'] = $uid;
$_SESSION['password_reset_prototype_code'] = $token;

auth_redirect('/new-password-reset-form', [
    'status' => 'success',
    'message' => 'Reset code generated. Use the code shown for this session.',
]);
