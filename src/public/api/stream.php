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
$stmt = $db->prepare("SELECT id, audio_path, status FROM tracks WHERE id = ? LIMIT 1");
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

if (!$track || (($track['status'] ?? '') !== 'published' && !$isAdmin)) {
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

$size = filesize($filePath) ?: 0;
$start = 0;
$end = $size > 0 ? $size - 1 : 0;
$length = $size;

$range = (string) ($_SERVER['HTTP_RANGE'] ?? '');
if ($range !== '' && preg_match('/bytes=(\d+)-(\d*)/', $range, $m)) {
    $start = (int) $m[1];
    if ($m[2] !== '') {
        $end = (int) $m[2];
    }
    if ($end >= $size) {
        $end = $size - 1;
    }
    if ($start < 0) {
        $start = 0;
    }
    if ($start > $end) {
        http_response_code(416);
        header('Content-Range: bytes */' . $size);
        $db->close();
        exit;
    }
    $length = $end - $start + 1;
    http_response_code(206);
    header('Content-Range: bytes ' . $start . '-' . $end . '/' . $size);
}

header('Content-Type: audio/mpeg');
header('Accept-Ranges: bytes');
header('Content-Length: ' . $length);
header('Cache-Control: public, max-age=86400');

$shouldCount = $range === '' || str_starts_with($range, 'bytes=0-');
if ($shouldCount) {
    $upd = $db->prepare('UPDATE tracks SET stream_count = stream_count + 1 WHERE id = ?');
    $upd->bind_param('i', $trackId);
    $upd->execute();
    $upd->close();

    $sid = session_id() ?: null;
    $uid = isset($_SESSION['user_id']) ? (int) $_SESSION['user_id'] : null;
    $ua = substr((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 255);
    $ins = $db->prepare('INSERT INTO stream_events (track_id, user_id, session_id, user_agent, played_seconds) VALUES (?, ?, ?, ?, NULL)');
    $ins->bind_param('iiss', $trackId, $uid, $sid, $ua);
    $ins->execute();
    $ins->close();
}

$db->close();

$fp = fopen($filePath, 'rb');
if ($fp === false) {
    http_response_code(500);
    exit('Cannot open audio stream');
}

fseek($fp, $start);
$remaining = $length;
while (!feof($fp) && $remaining > 0) {
    $chunk = fread($fp, min(8192, $remaining));
    if ($chunk === false) {
        break;
    }
    echo $chunk;
    $remaining -= strlen($chunk);
    if (connection_aborted()) {
        break;
    }
}
fclose($fp);
