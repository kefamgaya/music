<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    auth_redirect('/account-settings');
}
auth_require_csrf('/account-settings');

$email = trim((string) ($_POST['email'] ?? ''));
$phone = trim((string) ($_POST['phone'] ?? ''));
$currentPassword = (string) ($_POST['current_password'] ?? '');
$newPassword = (string) ($_POST['new_password'] ?? '');

$db = auth_db();
$userId = artist_current_user_id($db);

$stmt = $db->prepare('SELECT password_hash FROM users WHERE id = ? LIMIT 1');
$stmt->bind_param('i', $userId);
$stmt->execute();
$user = $stmt->get_result()->fetch_assoc();
$stmt->close();

if (!$user) {
    $db->close();
    auth_redirect('/account-settings', ['status' => 'error', 'message' => 'User not found.']);
}

$newHash = null;
if ($newPassword !== '') {
    if ($currentPassword === '' || !password_verify($currentPassword, (string) $user['password_hash'])) {
        $db->close();
        auth_redirect('/account-settings', ['status' => 'error', 'message' => 'Current password is invalid.']);
    }
    if (strlen($newPassword) < 8) {
        $db->close();
        auth_redirect('/account-settings', ['status' => 'error', 'message' => 'New password must be at least 8 characters.']);
    }
    $newHash = password_hash($newPassword, PASSWORD_DEFAULT);
}

if ($newHash) {
    $upd = $db->prepare('UPDATE users SET email = ?, phone = ?, password_hash = ?, updated_at = NOW() WHERE id = ?');
    $upd->bind_param('sssi', $email, $phone, $newHash, $userId);
} else {
    $upd = $db->prepare('UPDATE users SET email = ?, phone = ?, updated_at = NOW() WHERE id = ?');
    $upd->bind_param('ssi', $email, $phone, $userId);
}

$upd->execute();
$upd->close();
$db->close();

auth_redirect('/account-settings', ['status' => 'success', 'message' => 'Settings saved successfully.']);
