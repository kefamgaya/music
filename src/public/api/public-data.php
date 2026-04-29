<?php

declare(strict_types=1);

require __DIR__ . '/../auth/bootstrap.php';

header('Content-Type: application/json; charset=utf-8');

auth_start_session();
$db = auth_db();

function pub_out(array $payload): never
{
    echo json_encode($payload, JSON_UNESCAPED_SLASHES);
    exit;
}

function pub_tracks(mysqli $db, string $whereSql = '1=1', string $types = '', array $params = [], string $orderSql = 't.created_at DESC', int $limit = 20): array
{
    $limit = max(1, min($limit, 100));
    $sql = "
        SELECT
          t.id,
          t.title,
          t.description,
          t.cover_image_path,
          t.stream_count,
          t.download_count,
          t.like_count,
          t.created_at,
          ap.id AS artist_id,
          ap.stage_name,
          COALESCE(MAX(g.name), 'Uncategorized') AS genre_name
        FROM tracks t
        JOIN artist_profiles ap ON ap.id = t.artist_id
        LEFT JOIN track_genres tg ON tg.track_id = t.id
        LEFT JOIN genres g ON g.id = tg.genre_id
        WHERE t.status = 'published' AND {$whereSql}
        GROUP BY t.id
        ORDER BY {$orderSql}
        LIMIT {$limit}
    ";

    $stmt = $db->prepare($sql);
    if ($types !== '' && $params) {
        $stmt->bind_param($types, ...$params);
    }
    $stmt->execute();
    $res = $stmt->get_result();
    $rows = [];
    while ($r = $res->fetch_assoc()) {
        $r['stream_url'] = '/api/stream?track_id=' . $r['id'];
        $r['download_url'] = '/api/download?track_id=' . $r['id'];
        $r['cover_url'] = !empty($r['cover_image_path']) ? ('/api/cover-image?track_id=' . $r['id']) : null;
        $rows[] = $r;
    }
    $stmt->close();
    return $rows;
}

$action = (string) ($_GET['action'] ?? 'home');

if ($action === 'catalog') {
    $rows = pub_tracks($db, '1=1', '', [], 't.created_at DESC', 100);
    pub_out(['ok' => true, 'tracks' => $rows]);
}

if ($action === 'home') {
    $trending = pub_tracks($db, '1=1', '', [], '(t.stream_count * 1.0 + t.download_count * 2.0 + t.like_count * 3.0) DESC, t.created_at DESC', 10);
    $newReleases = pub_tracks($db, '1=1', '', [], 't.created_at DESC', 10);
    $popular = pub_tracks($db, '1=1', '', [], '(t.stream_count + t.download_count) DESC, t.created_at DESC', 10);
    $artistsSql = "
      SELECT ap.id AS artist_id, ap.stage_name, ap.profile_image_path,
             COUNT(t.id) AS published_tracks,
             COALESCE(SUM(t.stream_count),0) AS total_streams,
             COALESCE(SUM(t.download_count),0) AS total_downloads
      FROM artist_profiles ap
      LEFT JOIN tracks t ON t.artist_id = ap.id AND t.status = 'published'
      GROUP BY ap.id
      HAVING published_tracks > 0
      ORDER BY (total_streams + total_downloads) DESC, ap.stage_name ASC
      LIMIT 8
    ";
    $artistsRes = $db->query($artistsSql);
    $topArtists = [];
    while ($a = $artistsRes->fetch_assoc()) {
        $a['profile_image_url'] = !empty($a['profile_image_path']) ? ('/api/artist-image?artist_id=' . $a['artist_id']) : null;
        $topArtists[] = $a;
    }

    pub_out(['ok' => true, 'trending' => $trending, 'new_releases' => $newReleases, 'popular' => $popular, 'top_artists' => $topArtists]);
}

if ($action === 'search') {
    $q = trim((string) ($_GET['q'] ?? ''));
    if ($q === '') {
        pub_out(['ok' => true, 'query' => '', 'results' => []]);
    }
    $like = '%' . $q . '%';
    $results = pub_tracks(
        $db,
        '(t.title LIKE ? OR ap.stage_name LIKE ? OR g.name LIKE ?)',
        'sss',
        [$like, $like, $like],
        '(t.stream_count + t.download_count + t.like_count) DESC, t.created_at DESC',
        30
    );
    pub_out(['ok' => true, 'query' => $q, 'results' => $results]);
}

if ($action === 'liked') {
    $uid = isset($_SESSION['user_id']) ? (int) $_SESSION['user_id'] : 0;
    if ($uid > 0) {
        $sql = "
            SELECT
              t.id,
              t.title,
              t.description,
              t.cover_image_path,
              t.stream_count,
              t.download_count,
              t.like_count,
              t.created_at,
              ap.id AS artist_id,
              ap.stage_name,
              COALESCE(MAX(g.name), 'Uncategorized') AS genre_name
            FROM likes l
            JOIN tracks t ON t.id = l.track_id AND t.status = 'published'
            JOIN artist_profiles ap ON ap.id = t.artist_id
            LEFT JOIN track_genres tg ON tg.track_id = t.id
            LEFT JOIN genres g ON g.id = tg.genre_id
            WHERE l.user_id = ?
            GROUP BY t.id
            ORDER BY l.created_at DESC
            LIMIT 30
        ";
        $stmt = $db->prepare($sql);
        $stmt->bind_param('i', $uid);
        $stmt->execute();
        $res = $stmt->get_result();
        $rows = [];
        while ($r = $res->fetch_assoc()) {
            $r['cover_url'] = !empty($r['cover_image_path']) ? ('/api/cover-image?track_id=' . $r['id']) : null;
            $rows[] = $r;
        }
        $stmt->close();
        pub_out(['ok' => true, 'source' => 'user_likes', 'tracks' => $rows]);
    }

    $rows = pub_tracks($db, '1=1', '', [], 't.like_count DESC, t.created_at DESC', 30);
    pub_out(['ok' => true, 'source' => 'top_liked', 'tracks' => $rows]);
}

if ($action === 'trending') {
    $rows = pub_tracks($db, '1=1', '', [], '(t.stream_count * 1.0 + t.download_count * 2.0 + t.like_count * 3.0) DESC, t.created_at DESC', 30);
    pub_out(['ok' => true, 'tracks' => $rows]);
}

if ($action === 'popular') {
    $rows = pub_tracks($db, '1=1', '', [], '(t.stream_count + t.download_count) DESC, t.created_at DESC', 30);
    pub_out(['ok' => true, 'tracks' => $rows]);
}

if ($action === 'new_releases') {
    $rows = pub_tracks($db, '1=1', '', [], 't.created_at DESC', 30);
    pub_out(['ok' => true, 'tracks' => $rows]);
}

if ($action === 'genres') {
    $sql = "
      SELECT g.id, g.name, g.slug, COUNT(tg.track_id) AS track_count
      FROM genres g
      LEFT JOIN track_genres tg ON tg.genre_id = g.id
      LEFT JOIN tracks t ON t.id = tg.track_id AND t.status = 'published'
      GROUP BY g.id
      ORDER BY g.name ASC
    ";
    $res = $db->query($sql);
    $rows = [];
    while ($r = $res->fetch_assoc()) {
        $rows[] = $r;
    }
    pub_out(['ok' => true, 'genres' => $rows]);
}

if ($action === 'genre') {
    $slug = trim((string) ($_GET['slug'] ?? ''));
    if ($slug === '') {
        $g = $db->query('SELECT slug FROM genres ORDER BY id ASC LIMIT 1')->fetch_assoc();
        $slug = (string) ($g['slug'] ?? '');
    }

    $gStmt = $db->prepare('SELECT id, name, slug, description FROM genres WHERE slug = ? LIMIT 1');
    $gStmt->bind_param('s', $slug);
    $gStmt->execute();
    $genre = $gStmt->get_result()->fetch_assoc();
    $gStmt->close();

    if (!$genre) {
        pub_out(['ok' => false, 'message' => 'Genre not found']);
    }

    $rows = pub_tracks($db, 'tg.genre_id = ?', 'i', [(int) $genre['id']], 't.created_at DESC', 30);
    pub_out(['ok' => true, 'genre' => $genre, 'tracks' => $rows]);
}

if ($action === 'artist') {
    $artistId = (int) ($_GET['artist_id'] ?? 0);
    if ($artistId <= 0) {
        pub_out(['ok' => false, 'message' => 'Artist id is required.']);
    }

    $stmt = $db->prepare('SELECT ap.id, ap.stage_name, ap.bio, ap.genre_summary, ap.profile_image_path, u.display_name FROM artist_profiles ap JOIN users u ON u.id = ap.user_id WHERE ap.id = ? LIMIT 1');
    $stmt->bind_param('i', $artistId);
    $stmt->execute();
    $artist = $stmt->get_result()->fetch_assoc();
    $stmt->close();

    if (!$artist) {
        pub_out(['ok' => false, 'message' => 'Artist not found']);
    }
    $artist['profile_image_url'] = !empty($artist['profile_image_path']) ? ('/api/artist-image?artist_id=' . $artist['id']) : null;

    $tracks = pub_tracks($db, 't.artist_id = ?', 'i', [$artistId], 't.created_at DESC', 20);
    pub_out(['ok' => true, 'artist' => $artist, 'tracks' => $tracks]);
}

if ($action === 'track') {
    $trackId = (int) ($_GET['track_id'] ?? 0);
    if ($trackId <= 0) {
        pub_out(['ok' => false, 'message' => 'Track id is required.']);
    }

    $rows = pub_tracks($db, 't.id = ?', 'i', [$trackId], 't.created_at DESC', 1);
    if (!$rows) {
        pub_out(['ok' => false, 'message' => 'Track not found']);
    }
    pub_out(['ok' => true, 'track' => $rows[0]]);
}

pub_out(['ok' => false, 'message' => 'Unknown action']);
