<?php

declare(strict_types=1);

require __DIR__ . '/../auth/bootstrap.php';

function artist_current_user_id(mysqli $db): int
{
    return auth_require_role($db, ['artist', 'admin']);
}

function artist_profile_id(mysqli $db, int $userId): int
{
    $stmt = $db->prepare('SELECT id FROM artist_profiles WHERE user_id = ? LIMIT 1');
    $stmt->bind_param('i', $userId);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    $stmt->close();

    if ($row) {
        return (int) $row['id'];
    }

    auth_create_artist_profile_if_needed($db, $userId, 'Demo Artist');

    $stmt2 = $db->prepare('SELECT id FROM artist_profiles WHERE user_id = ? LIMIT 1');
    $stmt2->bind_param('i', $userId);
    $stmt2->execute();
    $row2 = $stmt2->get_result()->fetch_assoc();
    $stmt2->close();

    return (int) ($row2['id'] ?? 0);
}

function artist_slugify(string $value): string
{
    $value = strtolower(trim($value));
    $value = preg_replace('/[^a-z0-9]+/', '-', $value) ?? '';
    $value = trim($value, '-');
    if ($value === '') {
        $value = 'track';
    }
    return $value;
}

function artist_unique_track_slug(mysqli $db, int $artistId, string $title): string
{
    $base = artist_slugify($title);
    $slug = $base;
    $i = 1;

    while (true) {
        $stmt = $db->prepare('SELECT id FROM tracks WHERE artist_id = ? AND slug = ? LIMIT 1');
        $stmt->bind_param('is', $artistId, $slug);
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

function artist_resolve_genre_id(mysqli $db, ?string $name): ?int
{
    $name = trim((string) $name);
    if ($name === '') {
        return null;
    }

    $stmt = $db->prepare('SELECT id FROM genres WHERE name = ? LIMIT 1');
    $stmt->bind_param('s', $name);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    $stmt->close();
    if ($row) {
        return (int) $row['id'];
    }

    $slug = artist_slugify($name);
    $insert = $db->prepare('INSERT INTO genres (name, slug, is_active) VALUES (?, ?, 1)');
    $insert->bind_param('ss', $name, $slug);
    if ($insert->execute()) {
        $id = (int) $insert->insert_id;
        $insert->close();
        return $id;
    }

    $insert->close();
    return null;
}

function artist_storage_root(): string
{
    $fromEnv = trim((string) getenv('STORAGE_ROOT'));
    if ($fromEnv !== '') {
        return rtrim($fromEnv, '/');
    }

    return rtrim(__DIR__ . '/../../../storage', '/');
}

function artist_ensure_storage_dirs(): void
{
    $root = artist_storage_root();
    $audioDir = $root . '/audio';
    $imagesDir = $root . '/images';

    if (!is_dir($audioDir)) {
        mkdir($audioDir, 0775, true);
    }

    if (!is_dir($imagesDir)) {
        mkdir($imagesDir, 0775, true);
    }
}

/**
 * @return array{ok: bool, path?: string, size?: int, error?: string}
 */
function artist_store_uploaded_file(string $field, string $targetFolder, array $allowedExt, int $maxBytes): array
{
    if (!isset($_FILES[$field])) {
        return ['ok' => false, 'error' => 'Missing upload field: ' . $field];
    }

    $file = $_FILES[$field];
    if (!is_array($file)) {
        return ['ok' => false, 'error' => 'Invalid upload payload.'];
    }

    $errorCode = (int) ($file['error'] ?? UPLOAD_ERR_NO_FILE);
    if ($errorCode === UPLOAD_ERR_NO_FILE) {
        return ['ok' => false, 'error' => 'No file uploaded.'];
    }

    if ($errorCode !== UPLOAD_ERR_OK) {
        return ['ok' => false, 'error' => 'Upload failed with code ' . $errorCode . '.'];
    }

    $size = (int) ($file['size'] ?? 0);
    if ($size <= 0) {
        return ['ok' => false, 'error' => 'Uploaded file is empty.'];
    }

    if ($size > $maxBytes) {
        return ['ok' => false, 'error' => 'File exceeds maximum size limit.'];
    }

    $originalName = (string) ($file['name'] ?? 'upload.bin');
    $ext = strtolower(pathinfo($originalName, PATHINFO_EXTENSION));
    if ($ext === '' || !in_array($ext, $allowedExt, true)) {
        return ['ok' => false, 'error' => 'Unsupported file type.'];
    }

    $tmpName = (string) ($file['tmp_name'] ?? '');
    if ($tmpName === '' || !file_exists($tmpName)) {
        return ['ok' => false, 'error' => 'Temporary upload file not found.'];
    }

    artist_ensure_storage_dirs();

    $safeName = date('YmdHis') . '_' . bin2hex(random_bytes(8)) . '.' . $ext;
    $relativePath = $targetFolder . '/' . $safeName;
    $absolutePath = artist_storage_root() . '/' . $relativePath;

    $moved = move_uploaded_file($tmpName, $absolutePath);
    if (!$moved) {
        $moved = rename($tmpName, $absolutePath);
    }

    if (!$moved) {
        return ['ok' => false, 'error' => 'Could not move uploaded file.'];
    }

    return [
        'ok' => true,
        'path' => $relativePath,
        'size' => $size,
    ];
}
