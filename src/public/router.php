<?php

declare(strict_types=1);

$slug = trim((string) ($_GET['slug'] ?? ''));
$slug = preg_replace('/[^a-z0-9\-]/', '', strtolower($slug)) ?? '';
$isRootRequest = $slug === '';

if ($isRootRequest) {
    $slug = 'home-discovery-hub-spotify-style';
}

if (!$isRootRequest && ($slug === 'home' || $slug === 'home-discovery-hub-spotify-style')) {
    header('Location: /', true, 301);
    exit;
}

$viewSlug = $slug;

$adminPages = [
    'admin-dashboard',
    'admin-users-management',
    'admin-artists-management',
    'admin-tracks-catalog',
    'admin-genres-management',
    'admin-track-review',
];

if (in_array($slug, $adminPages, true)) {
    require __DIR__ . '/admin/bootstrap.php';
    $db = auth_db();
    admin_current_user_id($db);
    $db->close();
}

$matches = glob(__DIR__ . '/views/*/' . $viewSlug . '.html') ?: [];
if ($matches && isset($matches[0]) && is_file($matches[0])) {
    header('Content-Type: text/html; charset=utf-8');
    readfile($matches[0]);
    exit;
}

http_response_code(404);
$fallback = __DIR__ . '/404.html';
if (is_file($fallback)) {
    header('Content-Type: text/html; charset=utf-8');
    readfile($fallback);
    exit;
}

echo '404 Not Found';
