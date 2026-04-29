<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    auth_redirect('/edit-track');
}
auth_require_csrf('/edit-track');

$trackId = (int) ($_POST['track_id'] ?? 0);
$title = trim((string) ($_POST['title'] ?? ''));
$description = trim((string) ($_POST['description'] ?? ''));
$genreName = trim((string) ($_POST['genre'] ?? ''));
$intent = (string) ($_POST['intent'] ?? 'publish');

if ($trackId <= 0 || $title === '') {
    auth_redirect('/edit-track', ['status' => 'error', 'message' => 'Track id and title are required.']);
}

$db = auth_db();
$userId = artist_current_user_id($db);
$artistId = artist_profile_id($db, $userId);

$check = $db->prepare('SELECT id FROM tracks WHERE id = ? AND artist_id = ? LIMIT 1');
$check->bind_param('ii', $trackId, $artistId);
$check->execute();
$exists = $check->get_result()->fetch_assoc();
$check->close();

if (!$exists) {
    $db->close();
    auth_redirect('/my-tracks-manage', ['status' => 'error', 'message' => 'Track not found for this artist.']);
}

$status = $intent === 'draft' ? 'draft' : 'pending_review';
$description = $description !== '' ? $description : null;

$currentStmt = $db->prepare('SELECT audio_path, cover_image_path, file_size_bytes FROM tracks WHERE id = ? AND artist_id = ? LIMIT 1');
$currentStmt->bind_param('ii', $trackId, $artistId);
$currentStmt->execute();
$current = $currentStmt->get_result()->fetch_assoc() ?: [];
$currentStmt->close();

$audioPath = (string) ($current['audio_path'] ?? '');
$coverPath = (string) ($current['cover_image_path'] ?? '');
$fileSizeBytes = (int) ($current['file_size_bytes'] ?? 0);

if (isset($_FILES['audio_file']) && (int) ($_FILES['audio_file']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
    $audioUpload = artist_store_uploaded_file('audio_file', 'audio', ['mp3'], 20 * 1024 * 1024);
    if (!$audioUpload['ok']) {
        $db->close();
        auth_redirect('/edit-track', ['status' => 'error', 'message' => $audioUpload['error'] ?? 'Audio upload failed.']);
    }
    $audioPath = (string) ($audioUpload['path'] ?? $audioPath);
    $fileSizeBytes = (int) ($audioUpload['size'] ?? $fileSizeBytes);
}

if (isset($_FILES['cover_image_file']) && (int) ($_FILES['cover_image_file']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
    $coverUpload = artist_store_uploaded_file('cover_image_file', 'images', ['jpg', 'jpeg', 'png', 'webp'], 5 * 1024 * 1024);
    if (!$coverUpload['ok']) {
        $db->close();
        auth_redirect('/edit-track', ['status' => 'error', 'message' => $coverUpload['error'] ?? 'Cover upload failed.']);
    }
    $coverPath = (string) ($coverUpload['path'] ?? $coverPath);
}

$update = $db->prepare('UPDATE tracks SET title = ?, description = ?, status = ?, audio_path = ?, cover_image_path = ?, file_size_bytes = ?, updated_at = NOW() WHERE id = ? AND artist_id = ?');
$update->bind_param('sssssiii', $title, $description, $status, $audioPath, $coverPath, $fileSizeBytes, $trackId, $artistId);
$update->execute();
$update->close();

$db->query('DELETE FROM track_genres WHERE track_id = ' . $trackId);
$genreId = artist_resolve_genre_id($db, $genreName);
if ($genreId) {
    $ins = $db->prepare('INSERT INTO track_genres (track_id, genre_id) VALUES (?, ?)');
    $ins->bind_param('ii', $trackId, $genreId);
    $ins->execute();
    $ins->close();
}

$db->close();

auth_redirect('/my-tracks-manage', ['status' => 'success', 'message' => 'Track updated.']);
