<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    auth_redirect('/create-account');
}
auth_require_csrf('/create-account');

$identity = trim((string) ($_POST['identity'] ?? ''));
$password = (string) ($_POST['password'] ?? '');
$passwordConfirm = (string) ($_POST['password_confirm'] ?? '');
$role = 'artist';
$acceptedTerms = isset($_POST['terms']) ? 1 : 0;

if ($identity === '' || $password === '' || $passwordConfirm === '') {
    auth_redirect('/create-account', ['status' => 'error', 'message' => 'Complete all required fields.']);
}

if ($password !== $passwordConfirm) {
    auth_redirect('/create-account', ['status' => 'error', 'message' => 'Passwords do not match.']);
}

if (strlen($password) < 8) {
    auth_redirect('/create-account', ['status' => 'error', 'message' => 'Password must be at least 8 characters.']);
}

if (!$acceptedTerms) {
    auth_redirect('/create-account', ['status' => 'error', 'message' => 'You must accept Terms and Privacy.']);
}

$parts = auth_identity_parts($identity);
if (!$parts['email'] && !$parts['phone']) {
    auth_redirect('/create-account', ['status' => 'error', 'message' => 'Enter a valid email or phone number.']);
}

$db = auth_db();

$exists = auth_find_user($db, $identity);
if ($exists) {
    auth_redirect('/create-account', ['status' => 'error', 'message' => 'Account already exists. Please log in.']);
}

$passwordHash = password_hash($password, PASSWORD_DEFAULT);
$displayName = $parts['email'] ? strtok((string) $parts['email'], '@') : ('user' . random_int(1000, 9999));

$insert = $db->prepare('INSERT INTO users (email, phone, password_hash, role, display_name, is_active) VALUES (?, ?, ?, ?, ?, 1)');
$insert->bind_param('sssss', $parts['email'], $parts['phone'], $passwordHash, $role, $displayName);

if (!$insert->execute()) {
    $insert->close();
    $db->close();
    auth_redirect('/create-account', ['status' => 'error', 'message' => 'Could not create account. Try again.']);
}

$userId = (int) $insert->insert_id;
$insert->close();

$user = [
    'id' => $userId,
    'role' => $role,
];

auth_create_artist_profile_if_needed($db, $userId, ucfirst((string) $displayName));

auth_login_user($user);
$db->close();

auth_redirect('/artist-dashboard', ['status' => 'success', 'message' => 'Artist account created.']);
