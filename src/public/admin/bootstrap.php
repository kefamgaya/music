<?php

declare(strict_types=1);

require __DIR__ . '/../auth/bootstrap.php';

function admin_current_user_id(mysqli $db): int
{
    return auth_require_role($db, ['admin'], '/admin-login');
}
