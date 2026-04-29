<?php

declare(strict_types=1);

require __DIR__ . '/../auth/bootstrap.php';

$artistId = (int) ($_GET['artist_id'] ?? 0);
if ($artistId <= 0) {
    http_response_code(400);
    exit('Invalid artist id');
}

$db = auth_db();
$stmt = $db->prepare('SELECT profile_image_path FROM artist_profiles WHERE id = ? LIMIT 1');
$stmt->bind_param('i', $artistId);
$stmt->execute();
$artist = $stmt->get_result()->fetch_assoc();
$stmt->close();
$db->close();

$imagePath = trim((string) ($artist['profile_image_path'] ?? ''));
if ($imagePath === '') {
    http_response_code(404);
    exit('Artist image not found');
}

$storageRoot = rtrim((string) (getenv('STORAGE_ROOT') ?: (__DIR__ . '/../../../storage')), '/');
$filePath = $storageRoot . '/' . ltrim($imagePath, '/');
if (!is_file($filePath)) {
    http_response_code(404);
    exit('Artist image file not found');
}

$mime = mime_content_type($filePath) ?: 'application/octet-stream';
header('Content-Type: ' . $mime);
header('Content-Length: ' . (string) (filesize($filePath) ?: 0));
header('Cache-Control: public, max-age=86400');
readfile($filePath);
