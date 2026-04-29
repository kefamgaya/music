<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

header('Content-Type: application/json; charset=utf-8');

$db = auth_db();
$userId = artist_current_user_id($db);
$artistId = artist_profile_id($db, $userId);

$action = (string) ($_GET['action'] ?? 'summary');

if ($action === 'profile') {
    $stmt = $db->prepare('SELECT u.id, u.email, u.phone, u.display_name, ap.id AS artist_id, ap.stage_name, ap.bio, ap.genre_summary, ap.profile_image_path FROM users u LEFT JOIN artist_profiles ap ON ap.user_id = u.id WHERE u.id = ? LIMIT 1');
    $stmt->bind_param('i', $userId);
    $stmt->execute();
    $profile = $stmt->get_result()->fetch_assoc() ?: [];
    $stmt->close();
    if (!empty($profile['artist_id']) && !empty($profile['profile_image_path'])) {
        $profile['profile_image_url'] = '/api/artist-image?artist_id=' . $profile['artist_id'];
    } else {
        $profile['profile_image_url'] = null;
    }

    echo json_encode(['ok' => true, 'profile' => $profile], JSON_UNESCAPED_SLASHES);
    $db->close();
    exit;
}

if ($action === 'tracks') {
    $sql = "
        SELECT
          t.id,
          t.title,
          t.description,
          t.status,
          t.cover_image_path,
          t.stream_count,
          t.download_count,
          t.created_at,
          COALESCE(MAX(g.name), '') AS genre_name
        FROM tracks t
        LEFT JOIN track_genres tg ON tg.track_id = t.id
        LEFT JOIN genres g ON g.id = tg.genre_id
        WHERE t.artist_id = ? AND t.status <> 'archived'
        GROUP BY t.id
        ORDER BY t.created_at DESC
        LIMIT 50
    ";
    $stmt = $db->prepare($sql);
    $stmt->bind_param('i', $artistId);
    $stmt->execute();
    $res = $stmt->get_result();
    $tracks = [];
    while ($row = $res->fetch_assoc()) {
        $row['cover_url'] = !empty($row['cover_image_path']) ? ('/api/cover-image?track_id=' . $row['id']) : null;
        $tracks[] = $row;
    }
    $stmt->close();

    echo json_encode(['ok' => true, 'tracks' => $tracks], JSON_UNESCAPED_SLASHES);
    $db->close();
    exit;
}

if ($action === 'genres') {
    $result = $db->query('SELECT name FROM genres WHERE is_active = 1 ORDER BY name ASC');
    $genres = [];
    if ($result) {
        while ($row = $result->fetch_assoc()) {
            $genres[] = $row;
        }
        $result->close();
    }

    echo json_encode(['ok' => true, 'genres' => $genres], JSON_UNESCAPED_SLASHES);
    $db->close();
    exit;
}

$profileStmt = $db->prepare('SELECT u.display_name, u.role, ap.id AS artist_id, ap.stage_name, ap.bio, ap.genre_summary, ap.profile_image_path FROM users u LEFT JOIN artist_profiles ap ON ap.user_id = u.id WHERE u.id = ? LIMIT 1');
$profileStmt->bind_param('i', $userId);
$profileStmt->execute();
$profile = $profileStmt->get_result()->fetch_assoc() ?: [];
$profileStmt->close();
if (!empty($profile['artist_id']) && !empty($profile['profile_image_path'])) {
    $profile['profile_image_url'] = '/api/artist-image?artist_id=' . $profile['artist_id'];
} else {
    $profile['profile_image_url'] = null;
}

$summarySql = '
    SELECT
      COUNT(*) AS tracks_uploaded,
      COALESCE(SUM(stream_count), 0) AS total_streams,
      COALESCE(SUM(download_count), 0) AS total_downloads,
      COALESCE(SUM(like_count), 0) AS total_likes
    FROM tracks
    WHERE artist_id = ? AND status <> "archived"
';
$sum = $db->prepare($summarySql);
$sum->bind_param('i', $artistId);
$sum->execute();
$summary = $sum->get_result()->fetch_assoc() ?: [
    'tracks_uploaded' => 0,
    'total_streams' => 0,
    'total_downloads' => 0,
    'total_likes' => 0,
];
$sum->close();

$recentSql = "
    SELECT
      t.id,
      t.title,
      t.status,
      t.cover_image_path,
      t.stream_count,
      t.download_count,
      t.created_at,
      COALESCE(MAX(g.name), '') AS genre_name
    FROM tracks t
    LEFT JOIN track_genres tg ON tg.track_id = t.id
    LEFT JOIN genres g ON g.id = tg.genre_id
    WHERE t.artist_id = ? AND t.status <> 'archived'
    GROUP BY t.id
    ORDER BY t.created_at DESC
    LIMIT 5
";
$recentStmt = $db->prepare($recentSql);
$recentStmt->bind_param('i', $artistId);
$recentStmt->execute();
$recentRes = $recentStmt->get_result();
$recentTracks = [];
while ($row = $recentRes->fetch_assoc()) {
    $row['cover_url'] = !empty($row['cover_image_path']) ? ('/api/cover-image?track_id=' . $row['id']) : null;
    $recentTracks[] = $row;
}
$recentStmt->close();

echo json_encode([
    'ok' => true,
    'summary' => $summary,
    'profile' => $profile,
    'recent_tracks' => $recentTracks,
], JSON_UNESCAPED_SLASHES);
$db->close();
