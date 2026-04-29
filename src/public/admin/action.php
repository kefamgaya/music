<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function admin_action_out(bool $ok, string $message, array $extra = []): never
{
    echo json_encode(array_merge(['ok' => $ok, 'message' => $message], $extra), JSON_UNESCAPED_SLASHES);
    exit;
}

function admin_slugify(string $value): string
{
    $value = strtolower(trim($value));
    $value = preg_replace('/[^a-z0-9]+/', '-', $value) ?? '';
    $value = trim($value, '-');
    return $value !== '' ? $value : 'genre';
}

function admin_unique_genre_slug(mysqli $db, string $name): string
{
    $base = admin_slugify($name);
    $slug = $base;
    $i = 1;
    while (true) {
        $stmt = $db->prepare('SELECT id FROM genres WHERE slug = ? LIMIT 1');
        $stmt->bind_param('s', $slug);
        $stmt->execute();
        $exists = $stmt->get_result()->fetch_assoc();
        $stmt->close();
        if (!$exists) {
            return $slug;
        }
        $i++;
        $slug = $base . '-' . $i;
    }
}

function admin_unique_genre_slug_except(mysqli $db, string $name, int $genreId): string
{
    $base = admin_slugify($name);
    $slug = $base;
    $i = 1;
    while (true) {
        $stmt = $db->prepare('SELECT id FROM genres WHERE slug = ? AND id <> ? LIMIT 1');
        $stmt->bind_param('si', $slug, $genreId);
        $stmt->execute();
        $exists = $stmt->get_result()->fetch_assoc();
        $stmt->close();
        if (!$exists) {
            return $slug;
        }
        $i++;
        $slug = $base . '-' . $i;
    }
}

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    http_response_code(405);
    admin_action_out(false, 'Use POST for admin actions.');
}

if (!auth_csrf_is_valid()) {
    http_response_code(403);
    admin_action_out(false, 'Session expired. Refresh and try again.');
}

$db = auth_db();
$adminId = admin_current_user_id($db);
$action = (string) ($_POST['action'] ?? '');

if ($action === 'set_user_status') {
    $userId = (int) ($_POST['user_id'] ?? 0);
    $isActive = (int) ($_POST['is_active'] ?? 0) === 1 ? 1 : 0;
    if ($userId <= 0 || $userId === $adminId) {
        $db->close();
        admin_action_out(false, 'Invalid user status change.');
    }

    $stmt = $db->prepare('UPDATE users SET is_active = ?, updated_at = NOW() WHERE id = ?');
    $stmt->bind_param('ii', $isActive, $userId);
    $stmt->execute();
    $stmt->close();

    $meta = json_encode(['is_active' => $isActive], JSON_UNESCAPED_SLASHES);
    $log = $db->prepare('INSERT INTO admin_actions (admin_user_id, target_type, target_id, action, metadata) VALUES (?, ?, ?, ?, ?)');
    $targetType = 'user';
    $logAction = $isActive ? 'activate_user' : 'disable_user';
    $log->bind_param('isiss', $adminId, $targetType, $userId, $logAction, $meta);
    $log->execute();
    $log->close();

    $db->close();
    admin_action_out(true, $isActive ? 'User activated.' : 'User disabled.');
}

if ($action === 'create_user') {
    $identity = trim((string) ($_POST['identity'] ?? ''));
    $role = (string) ($_POST['role'] ?? 'artist');
    $password = (string) ($_POST['password'] ?? '');
    if (!in_array($role, ['artist', 'admin'], true)) {
        $role = 'artist';
    }
    if ($identity === '' || strlen($password) < 8) {
        $db->close();
        admin_action_out(false, 'Enter an email/phone and a password with at least 8 characters.');
    }
    if (auth_find_user($db, $identity)) {
        $db->close();
        admin_action_out(false, 'A user with that email or phone already exists.');
    }

    $parts = auth_identity_parts($identity);
    if (!$parts['email'] && !$parts['phone']) {
        $db->close();
        admin_action_out(false, 'Enter a valid email or phone.');
    }

    $displayName = $parts['email'] ? strtok((string) $parts['email'], '@') : ('user' . random_int(1000, 9999));
    $passwordHash = password_hash($password, PASSWORD_DEFAULT);
    $stmt = $db->prepare('INSERT INTO users (email, phone, password_hash, role, display_name, is_active) VALUES (?, ?, ?, ?, ?, 1)');
    $stmt->bind_param('sssss', $parts['email'], $parts['phone'], $passwordHash, $role, $displayName);
    if (!$stmt->execute()) {
        $stmt->close();
        $db->close();
        admin_action_out(false, 'Could not create user.');
    }
    $userId = (int) $stmt->insert_id;
    $stmt->close();

    if ($role === 'artist') {
        auth_create_artist_profile_if_needed($db, $userId, ucfirst((string) $displayName));
    }

    $meta = json_encode(['role' => $role], JSON_UNESCAPED_SLASHES);
    $log = $db->prepare('INSERT INTO admin_actions (admin_user_id, target_type, target_id, action, metadata) VALUES (?, ?, ?, ?, ?)');
    $targetType = 'user';
    $logAction = 'create_user';
    $log->bind_param('isiss', $adminId, $targetType, $userId, $logAction, $meta);
    $log->execute();
    $log->close();

    $db->close();
    admin_action_out(true, 'User created.');
}

if ($action === 'set_genre_status') {
    $genreId = (int) ($_POST['genre_id'] ?? 0);
    $isActive = (int) ($_POST['is_active'] ?? 0) === 1 ? 1 : 0;
    if ($genreId <= 0) {
        $db->close();
        admin_action_out(false, 'Invalid genre.');
    }

    $stmt = $db->prepare('UPDATE genres SET is_active = ?, updated_at = NOW() WHERE id = ?');
    $stmt->bind_param('ii', $isActive, $genreId);
    $stmt->execute();
    $stmt->close();

    $meta = json_encode(['is_active' => $isActive], JSON_UNESCAPED_SLASHES);
    $log = $db->prepare('INSERT INTO admin_actions (admin_user_id, target_type, target_id, action, metadata) VALUES (?, ?, ?, ?, ?)');
    $targetType = 'genre';
    $logAction = $isActive ? 'activate_genre' : 'deactivate_genre';
    $log->bind_param('isiss', $adminId, $targetType, $genreId, $logAction, $meta);
    $log->execute();
    $log->close();

    $db->close();
    admin_action_out(true, $isActive ? 'Genre activated.' : 'Genre deactivated.');
}

if ($action === 'update_genre') {
    $genreId = (int) ($_POST['genre_id'] ?? 0);
    $name = trim((string) ($_POST['name'] ?? ''));
    if ($genreId <= 0 || $name === '') {
        $db->close();
        admin_action_out(false, 'Genre name is required.');
    }

    $slug = admin_unique_genre_slug_except($db, $name, $genreId);
    $stmt = $db->prepare('UPDATE genres SET name = ?, slug = ?, updated_at = NOW() WHERE id = ?');
    $stmt->bind_param('ssi', $name, $slug, $genreId);
    if (!$stmt->execute()) {
        $stmt->close();
        $db->close();
        admin_action_out(false, 'Could not update genre.');
    }
    $stmt->close();

    $meta = json_encode(['name' => $name, 'slug' => $slug], JSON_UNESCAPED_SLASHES);
    $log = $db->prepare('INSERT INTO admin_actions (admin_user_id, target_type, target_id, action, metadata) VALUES (?, ?, ?, ?, ?)');
    $targetType = 'genre';
    $logAction = 'update_genre';
    $log->bind_param('isiss', $adminId, $targetType, $genreId, $logAction, $meta);
    $log->execute();
    $log->close();

    $db->close();
    admin_action_out(true, 'Genre updated.');
}

if ($action === 'create_genre') {
    $name = trim((string) ($_POST['name'] ?? ''));
    if ($name === '') {
        $db->close();
        admin_action_out(false, 'Genre name is required.');
    }

    $slug = admin_unique_genre_slug($db, $name);
    $description = trim((string) ($_POST['description'] ?? ''));
    $description = $description !== '' ? $description : null;
    $stmt = $db->prepare('INSERT INTO genres (name, slug, description, is_active) VALUES (?, ?, ?, 1)');
    $stmt->bind_param('sss', $name, $slug, $description);
    if (!$stmt->execute()) {
        $stmt->close();
        $db->close();
        admin_action_out(false, 'Could not create genre. It may already exist.');
    }
    $genreId = (int) $stmt->insert_id;
    $stmt->close();

    $meta = json_encode(['name' => $name, 'slug' => $slug], JSON_UNESCAPED_SLASHES);
    $log = $db->prepare('INSERT INTO admin_actions (admin_user_id, target_type, target_id, action, metadata) VALUES (?, ?, ?, ?, ?)');
    $targetType = 'genre';
    $logAction = 'create_genre';
    $log->bind_param('isiss', $adminId, $targetType, $genreId, $logAction, $meta);
    $log->execute();
    $log->close();

    $db->close();
    admin_action_out(true, 'Genre created.');
}

if ($action === 'set_track_status') {
    $trackId = (int) ($_POST['track_id'] ?? 0);
    $status = (string) ($_POST['status'] ?? '');
    if ($trackId <= 0 || !in_array($status, ['published', 'hidden', 'rejected', 'pending_review'], true)) {
        $db->close();
        admin_action_out(false, 'Invalid track status.');
    }

    $stmt = $db->prepare('UPDATE tracks SET status = ?, reviewed_by = ?, reviewed_at = NOW(), updated_at = NOW() WHERE id = ?');
    $stmt->bind_param('sii', $status, $adminId, $trackId);
    $stmt->execute();
    $stmt->close();

    $meta = json_encode(['status' => $status], JSON_UNESCAPED_SLASHES);
    $log = $db->prepare('INSERT INTO admin_actions (admin_user_id, target_type, target_id, action, metadata) VALUES (?, ?, ?, ?, ?)');
    $targetType = 'track';
    $logAction = 'set_track_status';
    $log->bind_param('isiss', $adminId, $targetType, $trackId, $logAction, $meta);
    $log->execute();
    $log->close();

    $db->close();
    admin_action_out(true, 'Track status updated.');
}

if ($action === 'delete_track') {
    $trackId = (int) ($_POST['track_id'] ?? 0);
    if ($trackId <= 0) {
        $db->close();
        admin_action_out(false, 'Invalid track.');
    }

    $stmt = $db->prepare('DELETE FROM tracks WHERE id = ?');
    $stmt->bind_param('i', $trackId);
    $stmt->execute();
    $stmt->close();

    $meta = json_encode(['deleted' => true], JSON_UNESCAPED_SLASHES);
    $log = $db->prepare('INSERT INTO admin_actions (admin_user_id, target_type, target_id, action, metadata) VALUES (?, ?, ?, ?, ?)');
    $targetType = 'track';
    $logAction = 'delete_track';
    $log->bind_param('isiss', $adminId, $targetType, $trackId, $logAction, $meta);
    $log->execute();
    $log->close();

    $db->close();
    admin_action_out(true, 'Track deleted.');
}

$db->close();
admin_action_out(false, 'Unknown admin action.');
