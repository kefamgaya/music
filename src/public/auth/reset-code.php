<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

auth_start_session();
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$code = (string) ($_SESSION['password_reset_prototype_code'] ?? '');
if ($code === '') {
    echo json_encode(['ok' => false, 'message' => 'No reset code is available for this session.'], JSON_UNESCAPED_SLASHES);
    exit;
}

echo json_encode(['ok' => true, 'code' => $code], JSON_UNESCAPED_SLASHES);
