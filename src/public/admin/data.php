<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

header('Content-Type: application/json; charset=utf-8');

function admin_out(array $payload): never
{
    echo json_encode($payload, JSON_UNESCAPED_SLASHES);
    exit;
}

$db = auth_db();
$adminId = admin_current_user_id($db);
$action = (string) ($_GET['action'] ?? 'dashboard');

if ($action === 'dashboard') {
    $sum = [
        'registered_artists' => 0,
        'total_tracks' => 0,
        'streams' => 0,
        'downloads' => 0,
    ];

    $r1 = $db->query("SELECT COUNT(*) AS c FROM users WHERE role='artist' AND is_active=1")->fetch_assoc();
    $sum['registered_artists'] = (int) ($r1['c'] ?? 0);

    $r2 = $db->query("SELECT COUNT(*) AS c, COALESCE(SUM(stream_count),0) AS s, COALESCE(SUM(download_count),0) AS d FROM tracks WHERE status='published'")->fetch_assoc();
    $sum['total_tracks'] = (int) ($r2['c'] ?? 0);
    $sum['streams'] = (int) ($r2['s'] ?? 0);
    $sum['downloads'] = (int) ($r2['d'] ?? 0);
    $r3 = $db->query("SELECT COUNT(*) AS c FROM tracks WHERE status='pending_review'")->fetch_assoc();
    $sum['pending_review'] = (int) ($r3['c'] ?? 0);

    $recent = $db->query("SELECT t.id,t.title,t.status,t.created_at,ap.stage_name FROM tracks t LEFT JOIN artist_profiles ap ON ap.id=t.artist_id ORDER BY t.created_at DESC LIMIT 10");
    $rows = [];
    while ($r = $recent->fetch_assoc()) {
        $rows[] = $r;
    }

    admin_out(['ok' => true, 'summary' => $sum, 'recent_uploads' => $rows]);
}

if ($action === 'users') {
    $q = trim((string) ($_GET['q'] ?? ''));
    $where = '1=1';
    $types = '';
    $params = [];
    if ($q !== '') {
        $where = '(u.email LIKE ? OR u.phone LIKE ? OR u.display_name LIKE ?)';
        $like = '%' . $q . '%';
        $types = 'sss';
        $params = [$like, $like, $like];
    }

    $sql = "SELECT u.id,u.email,u.phone,u.display_name,u.role,u.is_active,u.created_at FROM users u WHERE {$where} ORDER BY u.created_at DESC LIMIT 100";
    $stmt = $db->prepare($sql);
    if ($types !== '') {
        $stmt->bind_param($types, ...$params);
    }
    $stmt->execute();
    $res = $stmt->get_result();
    $rows = [];
    while ($r = $res->fetch_assoc()) {
        $rows[] = $r;
    }
    $stmt->close();
    admin_out(['ok' => true, 'users' => $rows]);
}

if ($action === 'artists') {
    $sql = "
      SELECT ap.id,ap.stage_name,ap.genre_summary,ap.created_at,u.id AS user_id,u.email,u.is_active,
             (SELECT COUNT(*) FROM tracks t WHERE t.artist_id=ap.id) AS track_count
      FROM artist_profiles ap
      JOIN users u ON u.id=ap.user_id
      ORDER BY ap.created_at DESC
      LIMIT 100
    ";
    $res = $db->query($sql);
    $rows = [];
    while ($r = $res->fetch_assoc()) {
      $rows[] = $r;
    }
    admin_out(['ok' => true, 'artists' => $rows]);
}

if ($action === 'tracks') {
    $status = trim((string) ($_GET['status'] ?? ''));
    $artistId = (int) ($_GET['artist_id'] ?? 0);
    $where = "1=1";
    $types = '';
    $params = [];
    if ($status !== '') {
        $where = 't.status = ?';
        $types = 's';
        $params = [$status];
    }
    if ($artistId > 0) {
        $where .= ' AND t.artist_id = ?';
        $types .= 'i';
        $params[] = $artistId;
    }

    $sql = "
      SELECT t.id,t.title,t.status,t.stream_count,t.download_count,t.created_at,
             t.cover_image_path,
             COALESCE(MAX(g.name),'Uncategorized') AS genre_name,
             ap.stage_name
      FROM tracks t
      LEFT JOIN artist_profiles ap ON ap.id=t.artist_id
      LEFT JOIN track_genres tg ON tg.track_id=t.id
      LEFT JOIN genres g ON g.id=tg.genre_id
      WHERE {$where}
      GROUP BY t.id
      ORDER BY t.created_at DESC
      LIMIT 120
    ";
    $stmt = $db->prepare($sql);
    if ($types !== '') {
        $stmt->bind_param($types, ...$params);
    }
    $stmt->execute();
    $res = $stmt->get_result();
    $rows = [];
    while ($r = $res->fetch_assoc()) {
        $r['cover_url'] = !empty($r['cover_image_path']) ? ('/api/cover-image?track_id=' . $r['id']) : null;
        $rows[] = $r;
    }
    $stmt->close();
    admin_out(['ok' => true, 'tracks' => $rows]);
}

if ($action === 'track_detail') {
    $trackId = (int) ($_GET['track_id'] ?? 0);
    if ($trackId <= 0) {
        admin_out(['ok' => false, 'message' => 'Track id is required.']);
    }

    $sql = "
      SELECT t.id,t.title,t.description,t.audio_path,t.cover_image_path,t.file_size_bytes,t.status,
             t.stream_count,t.download_count,t.created_at,t.updated_at,t.review_notes,
             COALESCE(MAX(g.name),'Uncategorized') AS genre_name,
             ap.stage_name
      FROM tracks t
      LEFT JOIN artist_profiles ap ON ap.id=t.artist_id
      LEFT JOIN track_genres tg ON tg.track_id=t.id
      LEFT JOIN genres g ON g.id=tg.genre_id
      WHERE t.id = ?
      GROUP BY t.id
      LIMIT 1
    ";
    $stmt = $db->prepare($sql);
    $stmt->bind_param('i', $trackId);
    $stmt->execute();
    $track = $stmt->get_result()->fetch_assoc();
    $stmt->close();
    if (!$track) {
        admin_out(['ok' => false, 'message' => 'Track not found.']);
    }
    $track['cover_url'] = !empty($track['cover_image_path']) ? ('/api/cover-image?track_id=' . $track['id']) : null;
    $track['stream_url'] = '/api/stream?track_id=' . $track['id'];
    admin_out(['ok' => true, 'track' => $track]);
}

if ($action === 'genres') {
    $sql = "
      SELECT g.id,g.name,g.slug,g.is_active,COUNT(t.id) AS track_count
      FROM genres g
      LEFT JOIN track_genres tg ON tg.genre_id=g.id
      LEFT JOIN tracks t ON t.id=tg.track_id AND t.status='published'
      GROUP BY g.id
      ORDER BY g.name ASC
    ";
    $res = $db->query($sql);
    $rows = [];
    while ($r = $res->fetch_assoc()) {
        $rows[] = $r;
    }
    admin_out(['ok' => true, 'genres' => $rows]);
}

admin_out(['ok' => false, 'message' => 'Unknown action', 'admin_id' => $adminId]);
