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
$stmt = $db->prepare("SELECT id, title, audio_path, status FROM tracks WHERE id = ? LIMIT 1");
$stmt->bind_param('i', $trackId);
$stmt->execute();
$track = $stmt->get_result()->fetch_assoc();
$stmt->close();

if (!$track || ($track['status'] ?? '') !== 'published') {
    http_response_code(404);
    $db->close();
    exit('Track not found');
}

$storageRoot = rtrim((string) (getenv('STORAGE_ROOT') ?: (__DIR__ . '/../../../storage')), '/');
$filePath = $storageRoot . '/' . ltrim((string) $track['audio_path'], '/');

if (!is_file($filePath)) {
    http_response_code(404);
    $db->close();
    exit('Audio file not found');
}

$upd = $db->prepare('UPDATE tracks SET download_count = download_count + 1 WHERE id = ?');
$upd->bind_param('i', $trackId);
$upd->execute();
$upd->close();

$sid = session_id() ?: null;
$uid = isset($_SESSION['user_id']) ? (int) $_SESSION['user_id'] : null;
$ua = substr((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 255);
$bytes = filesize($filePath) ?: null;
$ins = $db->prepare('INSERT INTO download_events (track_id, user_id, session_id, user_agent, delivered_bytes) VALUES (?, ?, ?, ?, ?)');
$ins->bind_param('iissi', $trackId, $uid, $sid, $ua, $bytes);
$ins->execute();
$ins->close();

$db->close();

$safeName = preg_replace('/[^a-z0-9\-]+/i', '-', (string) $track['title']) ?: 'track';
$safeName = trim((string) $safeName, '-');
if ($safeName === '') {
    $safeName = 'track';
}

header('Content-Type: audio/mpeg');
header('Content-Length: ' . (string) filesize($filePath));
header('Content-Disposition: attachment; filename="' . $safeName . '.mp3"');
header('Cache-Control: no-store');
readfile($filePath);
