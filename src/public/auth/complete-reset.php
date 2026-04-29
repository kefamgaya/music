<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    auth_redirect('/new-password-reset-form');
}
auth_require_csrf('/new-password-reset-form');
auth_start_session();

$otpDigits = [
    (string) ($_POST['otp_1'] ?? ''),
    (string) ($_POST['otp_2'] ?? ''),
    (string) ($_POST['otp_3'] ?? ''),
    (string) ($_POST['otp_4'] ?? ''),
    (string) ($_POST['otp_5'] ?? ''),
    (string) ($_POST['otp_6'] ?? ''),
];
$otp = trim(implode('', $otpDigits));

$newPassword = (string) ($_POST['new_password'] ?? '');
$confirmPassword = (string) ($_POST['confirm_password'] ?? '');

if ($otp === '' || strlen($otp) < 6) {
    auth_redirect('/new-password-reset-form', ['status' => 'error', 'message' => 'Enter the 6-digit verification code.']);
}

if ($newPassword === '' || $confirmPassword === '') {
    auth_redirect('/new-password-reset-form', ['status' => 'error', 'message' => 'Enter and confirm new password.']);
}

if ($newPassword !== $confirmPassword) {
    auth_redirect('/new-password-reset-form', ['status' => 'error', 'message' => 'Passwords do not match.']);
}

if (strlen($newPassword) < 8) {
    auth_redirect('/new-password-reset-form', ['status' => 'error', 'message' => 'Password must be at least 8 characters.']);
}

$resetUserId = isset($_SESSION['password_reset_user_id']) ? (int) $_SESSION['password_reset_user_id'] : 0;
if ($resetUserId <= 0) {
    auth_redirect('/reset-password', ['status' => 'error', 'message' => 'Start password reset again.']);
}

$db = auth_db();
$q = $db->prepare('SELECT id, user_id, token_hash FROM password_reset_tokens WHERE user_id = ? AND used_at IS NULL AND expires_at > NOW() ORDER BY id DESC LIMIT 5');
$q->bind_param('i', $resetUserId);
$q->execute();
$result = $q->get_result();

$matchedToken = null;
while ($row = $result->fetch_assoc()) {
    if (!password_verify($otp, (string) $row['token_hash'])) {
        continue;
    }

    $matchedToken = $row;
    break;
}
$q->close();

if (!$matchedToken) {
    $db->close();
    auth_redirect('/new-password-reset-form', ['status' => 'error', 'message' => 'Invalid or expired code.']);
}

$newHash = password_hash($newPassword, PASSWORD_DEFAULT);

$updUser = $db->prepare('UPDATE users SET password_hash = ?, updated_at = NOW() WHERE id = ?');
$uid = (int) $matchedToken['user_id'];
$updUser->bind_param('si', $newHash, $uid);
$updUser->execute();
$updUser->close();

$mark = $db->prepare('UPDATE password_reset_tokens SET used_at = NOW() WHERE id = ?');
$tokenId = (int) $matchedToken['id'];
$mark->bind_param('i', $tokenId);
$mark->execute();
$mark->close();

$db->close();
unset($_SESSION['password_reset_user_id'], $_SESSION['password_reset_prototype_code']);

auth_redirect('/login-sign-in', ['status' => 'success', 'message' => 'Password updated. Please log in.']);
