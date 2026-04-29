# Local Bongo

Local Bongo is an audio-first PHP/MySQL music platform for Tanzanian underground artists.

Listeners do not need accounts. Public users can browse, search, play, and download published music anonymously. Accounts are only needed for artists who upload tracks and admins who manage the platform.

## What Works

- Public discovery pages for home, search, genres, trending, new releases, popular tracks, artist profile, track detail, streaming, and downloads.
- Artist accounts for profile management, MP3 upload, track editing, dashboard stats, and insights.
- Admin accounts for reviewing tracks, publishing/hiding/rejecting/deleting tracks, creating users, enabling/disabling artists and admins, and managing genres.
- MySQL storage for users, artists, tracks, genres, streams, downloads, reset tokens, and admin audit logs.

## Requirements

- PHP 8.1 or newer
- MySQL or MariaDB
- phpMyAdmin, if you prefer browser-based database setup
- Apache or Nginx with PHP enabled
- Writable `storage/audio` and `storage/images` folders

## Folder Overview

```text
src/public/                 Web root
src/public/router.php       Slug router for static HTML views
src/public/auth/            Login, registration, reset, CSRF helpers
src/public/artist/          Artist APIs and upload/update handlers
src/public/admin/           Admin APIs and admin write actions
src/public/api/             Public stream, download, image, catalog APIs
src/public/assets/          Shared CSS and JavaScript
src/public/views/           HTML views
storage/                    Database SQL and uploaded files
storage/audio/              MP3 files
storage/images/             Cover/profile images
```

## Database Setup With phpMyAdmin

1. Open phpMyAdmin.
2. Go to **Import**.
3. Choose `storage/local_bongo_full.sql`.
4. Click **Go**.
5. Confirm that a database named `local_bongo` was created.
6. Confirm these tables exist:
   - `users`
   - `artist_profiles`
   - `genres`
   - `tracks`
   - `track_genres`
   - `likes`
   - `stream_events`
   - `download_events`
   - `password_reset_tokens`
   - `admin_actions`

The SQL file includes a first admin account and a demo artist account:

```text
Admin:  admin@localbongo.test / ChangeMeAdmin123!
Artist: artist@localbongo.test / ChangeMeArtist123!
```

Change these passwords immediately after first login.

## Database Connection

The app reads database settings from environment variables:

```text
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=local_bongo
DB_USER=myuser
DB_PASSWORD=mypassword
STORAGE_ROOT=/absolute/path/to/storage
```

If no variables are set, the current fallback values are:

```text
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=local_bongo
DB_USER=myuser
DB_PASSWORD=mypassword
```

For production, set real environment variables instead of relying on defaults.

## Web Server Setup

Point the web server document root to:

```text
src/public
```

The app uses clean URLs. `/` is the public homepage showing all published music. Public pages are served as slugs like `/create-account`, and backend endpoints are called as clean paths like `/auth/login`, `/api/stream`, and `/admin/action`. The browser should not show `.php` in normal use.

Apache example:

```apache
DocumentRoot /path/to/Anthony/src/public

<Directory /path/to/Anthony/src/public>
    AllowOverride All
    Require all granted
</Directory>
```

Apache reads `src/public/.htaccess`, which maps clean endpoint URLs to the PHP handlers and redirects direct `.php` endpoint requests back to clean URLs.

Nginx example:

```nginx
root /path/to/Anthony/src/public;
index router.php;

rewrite ^/auth/(login|register|request-reset|complete-reset|logout|csrf|reset-code)/?$ /auth/$1.php last;
rewrite ^/artist/(data|upload-track|update-track|save-settings|save-profile)/?$ /artist/$1.php last;
rewrite ^/admin/(data|action|review-action)/?$ /admin/$1.php last;
rewrite ^/api/(public-data|stream|download|cover-image|artist-image)/?$ /api/$1.php last;
rewrite ^/home/?$ / permanent;
rewrite ^/home-discovery-hub-spotify-style/?$ / permanent;

location / {
    try_files $uri $uri/ /router.php?slug=$uri;
}

location ~ \.php$ {
    include fastcgi_params;
    fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;
    fastcgi_pass unix:/run/php/php-fpm.sock;
}
```

Adjust the PHP-FPM socket path for your server.

Optional Nginx redirects for direct `.php` endpoint URLs:

```nginx
rewrite ^/auth/(login|register|request-reset|complete-reset|logout|csrf|reset-code)\.php$ /auth/$1 permanent;
rewrite ^/artist/(data|upload-track|update-track|save-settings|save-profile)\.php$ /artist/$1 permanent;
rewrite ^/admin/(data|action|review-action)\.php$ /admin/$1 permanent;
rewrite ^/api/(public-data|stream|download|cover-image|artist-image)\.php$ /api/$1 permanent;
```

## How To Use

### Public Listener

No account is needed.

1. Open `/`.
2. Browse the homepage catalog of all published tracks, or jump into genres, trending, new releases, and popular tracks.
3. Press **Play** to stream a published track.
4. Press **Download** to download a published MP3.

### Artist

1. Open `/create-account`.
2. Create an artist account.
3. Sign in and open `/artist-dashboard`.
4. Upload an MP3 at `/upload-track`.
5. New uploads go to `pending_review`.
6. An admin must approve the track before public listeners can play/download it.

### Admin

1. Open `/admin-login`.
2. Sign in with an admin account.
3. Use:
   - `/admin-dashboard` for overview metrics
   - `/admin-users-management` for user activation and creation
   - `/admin-artists-management` for artist status and links
   - `/admin-tracks-catalog` for track publish/hide/delete actions
   - `/admin-track-review` for moderation
   - `/admin-genres-management` for genre creation, renaming, activation, and deactivation

## Track Moderation Flow

1. Artist uploads a track.
2. Track status becomes `pending_review`.
3. Admin opens the track in review.
4. Admin can:
   - Publish
   - Hide
   - Reject
   - Delete
5. Only `published` tracks are public.

Admins can preview pending/hidden tracks for moderation. Public users cannot.

## File Storage

Uploads are stored under `storage`:

```text
storage/audio
storage/images
```

Make sure PHP can write to both directories:

```bash
chmod -R 775 storage/audio storage/images
```

Use the correct owner/group for your server, such as `www-data`, `http`, or your hosting user.

## Security Notes

- Use HTTPS in production.
- Change seeded passwords immediately.
- Keep `storage` outside the public document root.
- Keep `display_errors` off in production.
- Set secure DB credentials through environment variables.
- Do not expose phpMyAdmin publicly without strong protection.
- Keep regular backups of both MySQL and `storage`.

## Verification Checklist

After setup, test:

- Public home loads without login.
- Public track play works for a published track.
- Public download works for a published track.
- Artist registration creates an artist dashboard account.
- Artist upload creates a `pending_review` track.
- Admin can approve the pending track.
- Approved track appears publicly.
- Admin can hide/reject/delete tracks.
- Admin can create and rename genres.
- Admin can create and disable users.
