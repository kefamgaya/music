<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    auth_redirect('/admin-track-review');
}
auth_require_csrf('/admin-track-review');

$db = auth_db();
$adminId = admin_current_user_id($db);

$trackId = (int) ($_POST['track_id'] ?? 0);
$decision = (string) ($_POST['decision'] ?? '');
$note = trim((string) ($_POST['review_note'] ?? ''));

if ($trackId <= 0 || !in_array($decision, ['approve', 'reject'], true)) {
    $db->close();
    auth_redirect('/admin-track-review', ['status' => 'error', 'message' => 'Invalid review request.']);
}

$newStatus = $decision === 'approve' ? 'published' : 'rejected';

$stmt = $db->prepare('UPDATE tracks SET status = ?, review_notes = ?, reviewed_by = ?, reviewed_at = NOW(), updated_at = NOW() WHERE id = ?');
$stmt->bind_param('ssii', $newStatus, $note, $adminId, $trackId);
$stmt->execute();
$stmt->close();

$action = $decision === 'approve' ? 'approve_track' : 'reject_track';
$meta = json_encode(['note' => $note], JSON_UNESCAPED_SLASHES);
$log = $db->prepare('INSERT INTO admin_actions (admin_user_id, target_type, target_id, action, metadata) VALUES (?, ?, ?, ?, ?)');
$targetType = 'track';
$log->bind_param('isiss', $adminId, $targetType, $trackId, $action, $meta);
$log->execute();
$log->close();

$db->close();

auth_redirect('/admin-track-review', ['status' => 'success', 'message' => 'Review decision saved.']);
