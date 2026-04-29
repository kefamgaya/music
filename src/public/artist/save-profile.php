<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

$isAjax = strtolower((string) ($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '')) === 'xmlhttprequest';

$finish = static function (bool $ok, string $message) use ($isAjax): never {
    if ($isAjax) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['ok' => $ok, 'message' => $message], JSON_UNESCAPED_SLASHES);
        exit;
    }

    auth_redirect('/edit-artist-profile', [
        'status' => $ok ? 'success' : 'error',
        'message' => $message,
    ]);
};

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    auth_redirect('/edit-artist-profile');
}
auth_require_csrf('/edit-artist-profile');

$displayName = trim((string) ($_POST['display_name'] ?? ''));
$bio = trim((string) ($_POST['biography'] ?? ''));
$genreSummary = trim((string) ($_POST['genre_summary'] ?? ''));
$removeProfileImage = isset($_POST['remove_profile_image']) && (string) $_POST['remove_profile_image'] === '1';

if ($displayName === '') {
    $finish(false, 'Display name is required.');
}

$db = auth_db();
$userId = artist_current_user_id($db);
$artistId = artist_profile_id($db, $userId);

$u = $db->prepare('UPDATE users SET display_name = ?, updated_at = NOW() WHERE id = ?');
$u->bind_param('si', $displayName, $userId);
$u->execute();
$u->close();

$a = $db->prepare('UPDATE artist_profiles SET stage_name = ?, bio = ?, genre_summary = ?, updated_at = NOW() WHERE id = ?');
$a->bind_param('sssi', $displayName, $bio, $genreSummary, $artistId);
$a->execute();
$a->close();

if ($removeProfileImage) {
    $remove = $db->prepare('UPDATE artist_profiles SET profile_image_path = NULL, updated_at = NOW() WHERE id = ?');
    $remove->bind_param('i', $artistId);
    $remove->execute();
    $remove->close();
}

if (isset($_FILES['profile_image_file']) && (int) ($_FILES['profile_image_file']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
    $imageUpload = artist_store_uploaded_file('profile_image_file', 'images', ['jpg', 'jpeg', 'png', 'webp'], 5 * 1024 * 1024);
    if (!$imageUpload['ok']) {
        $db->close();
        $finish(false, $imageUpload['error'] ?? 'Profile image upload failed.');
    }

    $profilePath = (string) ($imageUpload['path'] ?? '');
    $img = $db->prepare('UPDATE artist_profiles SET profile_image_path = ?, updated_at = NOW() WHERE id = ?');
    $img->bind_param('si', $profilePath, $artistId);
    $img->execute();
    $img->close();
}

$db->close();

$finish(true, 'Artist profile updated.');
