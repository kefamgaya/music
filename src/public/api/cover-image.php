<?php

declare(strict_types=1);

require __DIR__ . '/../auth/bootstrap.php';

auth_start_session();

$trackId = (int) ($_GET['track_id'] ?? 0);
if ($trackId <= 0) {
    http_response_code(400);
    exit('Invalid track id');
}

$db = auth_db();
$stmt = $db->prepare('SELECT cover_image_path, status FROM tracks WHERE id = ? LIMIT 1');
$stmt->bind_param('i', $trackId);
$stmt->execute();
$track = $stmt->get_result()->fetch_assoc();
$stmt->close();

$isAdmin = false;
$uid = isset($_SESSION['user_id']) ? (int) $_SESSION['user_id'] : 0;
if ($uid > 0) {
    $roleStmt = $db->prepare('SELECT role, is_active FROM users WHERE id = ? LIMIT 1');
    $roleStmt->bind_param('i', $uid);
    $roleStmt->execute();
    $user = $roleStmt->get_result()->fetch_assoc();
    $roleStmt->close();
    $isAdmin = $user && (string) ($user['role'] ?? '') === 'admin' && (int) ($user['is_active'] ?? 0) === 1;
}
$db->close();

if (!$track || (($track['status'] ?? '') !== 'published' && !$isAdmin)) {
    http_response_code(404);
    exit('Cover image not found');
}

$coverPath = trim((string) ($track['cover_image_path'] ?? ''));
if ($coverPath === '') {
    http_response_code(404);
    exit('Cover image not found');
}

$storageRoot = rtrim((string) (getenv('STORAGE_ROOT') ?: (__DIR__ . '/../../../storage')), '/');
$filePath = $storageRoot . '/' . ltrim($coverPath, '/');
if (!is_file($filePath)) {
    http_response_code(404);
    exit('Cover image file not found');
}

$mime = mime_content_type($filePath) ?: 'application/octet-stream';
header('Content-Type: ' . $mime);
header('Content-Length: ' . (string) (filesize($filePath) ?: 0));
header('Cache-Control: public, max-age=86400');
readfile($filePath);
