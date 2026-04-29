<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

$isAjax = strtolower((string) ($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '')) === 'xmlhttprequest';

$finish = static function (bool $ok, string $redirectPath, string $message) use ($isAjax): never {
    if ($isAjax) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode([
            'ok' => $ok,
            'message' => $message,
            'redirect' => $redirectPath,
        ], JSON_UNESCAPED_SLASHES);
        exit;
    }

    auth_redirect($redirectPath, [
        'status' => $ok ? 'success' : 'error',
        'message' => $message,
    ]);
};

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    auth_redirect('/upload-track');
}
auth_require_csrf('/upload-track');

$title = trim((string) ($_POST['title'] ?? ''));
$description = trim((string) ($_POST['description'] ?? ''));
$genreName = trim((string) ($_POST['genre'] ?? ''));
$releaseDate = trim((string) ($_POST['release_date'] ?? ''));
$intent = (string) ($_POST['intent'] ?? 'publish');

if ($title === '') {
    $finish(false, '/upload-track', 'Track title is required.');
}

$db = auth_db();
$userId = artist_current_user_id($db);
$artistId = artist_profile_id($db, $userId);

if ($artistId <= 0) {
    $db->close();
    $finish(false, '/upload-track', 'Artist profile not found.');
}

$slug = artist_unique_track_slug($db, $artistId, $title);
$status = $intent === 'draft' ? 'draft' : 'pending_review';
$visibility = 'public';
$releaseDate = $releaseDate !== '' ? $releaseDate : null;
$description = $description !== '' ? $description : null;

$audioUpload = artist_store_uploaded_file('audio_file', 'audio', ['mp3'], 20 * 1024 * 1024);
if (!$audioUpload['ok']) {
    $db->close();
    $finish(false, '/upload-track', $audioUpload['error'] ?? 'Audio upload failed.');
}

$coverPath = null;
if (isset($_FILES['cover_image_file']) && (int) ($_FILES['cover_image_file']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
    $coverUpload = artist_store_uploaded_file('cover_image_file', 'images', ['jpg', 'jpeg', 'png', 'webp'], 5 * 1024 * 1024);
    if (!$coverUpload['ok']) {
        $db->close();
        $finish(false, '/upload-track', $coverUpload['error'] ?? 'Cover upload failed.');
    }
    $coverPath = (string) ($coverUpload['path'] ?? null);
}

$audioPath = (string) ($audioUpload['path'] ?? '');
$fileSizeBytes = (int) ($audioUpload['size'] ?? 0);

$stmt = $db->prepare('INSERT INTO tracks (artist_id, title, slug, description, audio_path, cover_image_path, file_size_bytes, release_date, status, visibility, download_count, stream_count, like_count) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0)');
$stmt->bind_param('isssssisss', $artistId, $title, $slug, $description, $audioPath, $coverPath, $fileSizeBytes, $releaseDate, $status, $visibility);

if (!$stmt->execute()) {
    $stmt->close();
    $db->close();
    $finish(false, '/upload-track', 'Failed to save track.');
}

$trackId = (int) $stmt->insert_id;
$stmt->close();

$genreId = artist_resolve_genre_id($db, $genreName);
if ($genreId) {
    $tg = $db->prepare('INSERT INTO track_genres (track_id, genre_id) VALUES (?, ?)');
    $tg->bind_param('ii', $trackId, $genreId);
    $tg->execute();
    $tg->close();
}

$db->close();

$finish(true, '/my-tracks-manage?status=success&message=' . rawurlencode('Track uploaded successfully.'), 'Track uploaded successfully.');
