# UI Pages and Google Stitch Prompts

Reference: `mvp.md`, `architecture.md`. Use these prompts in **Google Stitch** (or similar UI generators) to produce consistent screens. **Global UI rules:** mobile-first responsive layout; **no drop shadows**; flat or subtle borders for depth; lightweight, fast-loading; audio-first (no video hero); Tanzania / East Africa underground music context; optional mix of **English and Swahili** labels where noted; no payments, no comments, no followers/DMs in MVP.

---

## Page index (all routes needed)

### Public & discovery

| # | Page | Primary users |
|---|------|----------------|
| 1 | Home / Discovery hub | All |
| 2 | Login | Registered users |
| 3 | Register (email or phone) | New users |
| 4 | Forgot password (request) | Registered users |
| 5 | Reset password (new password form) | Registered users |
| 6 | Search results (tracks + artists) | All |
| 7 | Trending | All |
| 8 | New releases | All |
| 9 | Popular tracks | All |
| 10 | Genres directory | All |
| 11 | Genre detail (tracks in genre) | All |
| 12 | Track detail (player + share + download) | All |
| 13 | Public artist profile | All |
| 19 | Liked songs / Favorites | Logged-in listeners |
| 20 | Account settings (minimal) | Logged-in users |
| 21 | About / mission (localized) | All |
| 22 | 404 Not found | All |

### Artist portal (MVP §5.1–5.2, dashboard, upload, edit/delete)

| # | Page | Primary users |
|---|------|----------------|
| 14 | Artist dashboard | Artists |
| 15 | Edit artist profile | Artists |
| 16 | Upload track | Artists |
| 17 | Edit track | Artists |
| 18 | My tracks (manage list) | Artists |
| 23 | Artist onboarding / Complete profile (first-time) | Artists |
| 24 | Track insights (per-track stats: streams, downloads, likes) | Artists |

### Admin (operational; supports MVP success metrics §12, security, and catalog health—not a listener-facing feature)

| # | Page | Primary users |
|---|------|----------------|
| 25 | Admin login | Platform admins |
| 26 | Admin dashboard (platform KPIs) | Admins |
| 27 | Admin users (listeners & artists) | Admins |
| 28 | Admin artists (registered artists list) | Admins |
| 29 | Admin tracks (catalog & moderation queue) | Admins |
| 30 | Admin track review (single track actions) | Admins |
| 31 | Admin genres (taxonomy) | Admins |

**Note:** Sharing uses **WhatsApp** and generic “copy link”; no separate share page—those actions live on the track page. Open Graph preview is for social apps, not a standalone UI.

**Artist vs listener:** MVP lists **underground artists** as primary users and **listeners / promoters** as secondary; promoter workflows use the same discovery and share UI (no separate promoter portal in MVP).

**Admin scope:** Not spelled out in `mvp.md`; included so operators can support **registered artists**, **upload volume**, **streams/downloads**, and **safe file handling** without building payment or advanced social features.

---

## Global design system prompt (run once or prepend to any screen)

Design a **design system snippet** for a web app: **typography** (readable on low-end phones), **8px spacing grid**, **primary + neutral palette** inspired by Tanzania (earth greens, warm sand, deep charcoal—not clichéd purple gradients), **accessible contrast**, **touch targets ≥ 44px**, **no box shadows** (use 1px borders or flat color blocks only), **single bottom audio player bar** pattern optional in specs. Icons: simple line icons. Loading: skeleton or compact spinner, not heavy animations. Data-light: avoid large hero images; prefer small artwork thumbnails.

**Admin UI variant (for screens 25–31):** Same **no-shadow** rule; prefer **neutral slate background**, **dense tables** readable on laptop, **left sidebar** with icons + labels (Dashboard, Users, Artists, Tracks, Genres), **top bar** with admin email and **Sign out**. Use **status pills** (e.g. Active, Pending, Hidden) with flat fills, not skeuomorphic chrome. Mobile: collapsible nav.

---

## 1. Home / Discovery hub

**Purpose:** Entry point; showcase value prop (low-data audio for Tanzanian underground music); quick paths to trending, new, genres, search.

**Stitch prompt:**

Design a **mobile-first home screen** for a music discovery web app focused on **underground artists in Tanzania**. Top: app name/logo and a **compact search field** (placeholder: “Search songs or artists”). Below: **horizontal scroll chips** for quick filters: Trending, New, Popular, Genres. Section **“Trending now”**: horizontal row of **track cards** (small square artwork, track title, artist name, tiny stream/download indicator). Section **“New releases”**: 3–5 vertical list rows with artwork thumbnail, title, artist. **Primary buttons**: “Browse all genres”, “Join as artist”. Footer: minimal links—About, Login. Aspirational one-line tagline under logo: affordable, audio-only, built for limited data. **No video**, no paywalls. Flat UI, **no shadows**, high contrast. Include empty-state-friendly layout (assume some content). Language: English UI with optional Swahili subtitle on tagline.

---

## 2. Login

**Purpose:** Email or phone + password; link to register and forgot password.

**Stitch prompt:**

Design a **login screen** (mobile width first). Fields: **identifier** (single field labeled “Email or phone number”), **password**, **primary button “Log in”**. Links: “Create account”, “Forgot password?”. Optional: short note “Low-data audio for Tanzania.” No social login buttons (not in MVP). Show **inline error** state example (wrong password). **No shadows**; clean form, large inputs. Optional brand mark at top.

---

## 3. Register

**Purpose:** Create account via email or phone; collect password; distinguish **listener** vs **artist** if using one form (radio or step).

**Stitch prompt:**

Design a **registration screen** with: **Email** OR **Phone number** (design with tab or single flow—pick one clear pattern), **password**, **confirm password**, **role selection**: “Listener” vs “Artist” (short explanation: artists can upload music). Checkbox: “I agree to terms” (placeholder). Primary button **“Create account”**. Link: “Already have an account? Log in”. Validation hints under fields (format, min length). Mobile-first, accessible labels. Flat UI, **no shadows**.

---

## 4. Forgot password (request)

**Purpose:** User submits email or phone to receive reset link/code.

**Stitch prompt:**

Design a **forgot password** page: title “Reset password”, short copy “We’ll send a link to your email or SMS to your phone.” Single field **email or phone**, primary button **“Send reset link”**, link back to Login. Success state mock: “Check your inbox or messages.” Calm, minimal; **no shadows**.

---

## 5. Reset password (new password form)

**Purpose:** Set new password from token (same screen for “enter code + new password” if SMS).

**Stitch prompt:**

Design **reset password** form: fields **new password**, **confirm new password**, primary **“Update password”**. Optional second variant with **OTP/code field** for phone reset. Show password strength hint (simple bar or text). Link to Login. Error state for mismatch. Mobile-first; **no shadows**.

---

## 6. Search results

**Purpose:** Unified search for **songs and artists**; low-data friendly list.

**Stitch prompt:**

Design **search results** page. Sticky top: **search input** with clear button, optional filter toggle **Tracks | Artists**. Results in **two sections** if mixed: **Artists** (avatar, name, genre chip), **Tracks** (artwork, title, artist, duration). **Empty state**: “No results—try another name.” **Loading state**: skeleton rows. Pagination or “Load more” at bottom. Emphasize **compact rows** to save scroll and data. **No shadows**; 1px dividers.

---

## 7. Trending

**Purpose:** Ranked list by streams + downloads (MVP).

**Stitch prompt:**

Design **Trending** page: title “Trending”, short subtitle “Based on streams and downloads.” **Numbered list** 1–20: rank number, **track artwork**, **track title**, **artist name**, small stats line “streams · downloads” (icon + numbers). Tap row leads to track (show chevron). Optional time filter chips: Today / This week / All time (visual only). Mobile-first list; **no shadows**; clear hierarchy on rank.

---

## 8. New releases

**Purpose:** Chronological newest tracks.

**Stitch prompt:**

Design **New releases** page: title “New releases”, sort label “Latest first.” Vertical list of **track rows** (artwork, title, artist, **released date** or “New” badge). Pull-to-refresh optional hint. Empty state for no tracks. Flat cards or rows with **border only**, no shadows.

---

## 9. Popular tracks

**Purpose:** Popular (not necessarily same algorithm as trending—UI can mirror trending with different title).

**Stitch prompt:**

Design **Popular tracks** page similar to Trending but titled **“Popular”** with subtitle “Most played overall.” Same row pattern: artwork, title, artist, play count emphasis. Avoid duplicate confusion with Trending by different header copy and icon. **No shadows.**

---

## 10. Genres directory

**Purpose:** Browse music by genre category.

**Stitch prompt:**

Design **Genres** directory: grid of **genre tiles** (2 columns on mobile): genre name, optional track count. Search/filter box at top “Filter genres”. Tap opens genre detail. Include **diverse genre examples** (Bongo Flava, Singeli, Hip hop, Gospel, etc.—illustrative). Flat tiles with **border**, no shadows.

---

## 11. Genre detail

**Purpose:** Tracks filtered by selected genre.

**Stitch prompt:**

Design **genre detail** page: **header** with genre name, back button, short description line. **Track list** (artwork, title, artist, duration). Subtabs optional: **Popular in genre** / **New in genre**. Bottom safe area if global player exists. **No shadows.**

---

## 12. Track detail (player + engagement)

**Purpose:** Audio playback, metadata, like, share (WhatsApp + copy link), download, stream/download counts; architecture notes **Open Graph** for link previews (design the **on-page** hero, not the external preview card).

**Stitch prompt:**

Design **track detail / now playing** screen (mobile-first). **Large square artwork**, **track title**, **artist name** (tappable to artist profile). **Inline audio player**: play/pause, scrub bar, current time / duration, buffer indicator. **Bitrate or quality label** small text “Optimized for low data.” Buttons row: **Like** (heart, toggled state), **Share** (opens sheet: **WhatsApp**, **Copy link**), **Download** (with file size estimate if space). Show **stats**: streams, downloads, likes count. **Genre** chip, **description** expandable text. No comments section. No video. **Sticky mini player** variant optional (collapsed bar). Flat design, **no shadows**; clear tap targets.

---

## 13. Public artist profile

**Purpose:** Name, bio, genre, profile image; list of tracks.

**Stitch prompt:**

Design **public artist profile**: **cover** area (simple gradient or solid + circular **profile photo** overlapping), **artist name**, **primary genre**, **bio** (2–3 lines then “Read more”). Button **“Share artist”** (WhatsApp + copy). **Tracks** section: sort **Latest** / **Popular**. Track rows consistent with rest of app. If user is **same artist**, show subtle **“Edit profile”** (only when logged in as owner—show as owner variant). **No followers count** (out of MVP). **No shadows.**

---

## 14. Artist dashboard

**Purpose:** Overview for artists: uploads count, total streams/downloads, quick actions.

**Stitch prompt:**

Design **artist dashboard** (logged-in artist). Greeting “Hello, [Name]”. **Stat cards in a row** (2x2 grid on mobile): **Tracks uploaded**, **Total streams**, **Total downloads**, **Likes received** (numbers only, no charts required for MVP). **Primary CTA**: **“Upload new track”**. Secondary: **“Manage tracks”**, **“Edit profile”**. Recent activity list optional (last 3 uploads). Navigation bar: Home, Dashboard, Upload, Profile. **No shadows**; use bordered cards.

---

## 15. Edit artist profile

**Purpose:** CRUD for name, biography, genre, profile image.

**Stitch prompt:**

Design **edit artist profile** form: **display name**, **biography** multiline, **genre** dropdown/chips, **profile image** upload with preview and remove, **Save** and **Cancel**. Show validation and max length hints. Mobile-first single column. **No shadows.**

---

## 16. Upload track

**Purpose:** Multipart upload MP3 + metadata; validation messaging.

**Stitch prompt:**

Design **upload track** screen: **file picker** “Choose MP3” with **file name** and **size** after selection; note “Max size: X MB.” Fields: **song title**, **artist name** (may auto-fill from profile), **genre**, **description** optional. Toggle or note **“Allow compressed download”** if offered. Primary **“Upload”** with progress bar and **cancel**. **Success state**: “Processing…” then “Published” with link to track. Error states: wrong file type, too large. **No shadows.**

---

## 17. Edit track

**Purpose:** Edit metadata; replace file optional; delete track.

**Stitch prompt:**

Design **edit track** page: same fields as upload (**title, genre, description**), show **current file** name and optional **replace file**. Destructive secondary: **“Delete track”** with confirmation modal (title, two buttons). **Save changes** primary. **No shadows.**

---

## 18. My tracks (manage list)

**Purpose:** List all uploads with edit/delete entry points.

**Stitch prompt:**

Design **my tracks** management list: each row **artwork**, **title**, **status** (Published / Processing), **streams**, **downloads**, overflow menu **Edit | Delete**. Top: **“Upload new track”** button. Empty state: “You haven’t uploaded any tracks yet” + CTA. Sort by **date** or **title**. **No shadows**; dividers between rows.

---

## 19. Liked songs / Favorites

**Purpose:** Logged-in user’s liked tracks.

**Stitch prompt:**

Design **Liked songs** page: title “Your likes”, list of **track rows** (artwork, title, artist, unlike heart). Empty state: “No likes yet—explore trending.” Logged-in nav indicator. Consistent with track row design elsewhere. **No shadows.**

---

## 20. Account settings (minimal)

**Purpose:** Change password, logout; optional email/phone display.

**Stitch prompt:**

Design **account settings**: sections **Account** (email/phone masked, **Change password** link), **Session** (**Log out** button full width). No payment section. Simple list layout; **no shadows.**

---

## 21. About / mission

**Purpose:** Localized trust and mission (Tanzania underground, low data).

**Stitch prompt:**

Design **About** page: short headings **“Our mission”**, **“Why audio-first”**, **“Built for Tanzania”** with 2–3 sentences each (use placeholder copy). Link **Back to home**. No stock photos required; optional simple illustration placeholder block. Readable typography; **no shadows.**

---

## 22. 404 Not found

**Purpose:** Friendly dead-end; navigation home.

**Stitch prompt:**

Design **404 page**: friendly message “This page doesn’t exist”, illustration or simple icon, button **“Go home”**, link **“Search music”**. On-brand colors; **no shadows.**

---

## 23. Artist onboarding / Complete profile (first-time)

**Purpose:** Guides new **Artist** accounts through MVP §5.1—name, biography, genre, profile image—before heavy upload use. Reduces incomplete profiles.

**Stitch prompt:**

Design a **3-step onboarding wizard** (mobile-first) for artists who just registered. **Step 1:** “Tell us who you are”—**display name**, **primary genre** (chips or select). **Step 2:** **Biography** textarea with character count. **Step 3:** **Profile photo** upload with circular crop preview and skip option. **Progress indicator** (1–2–3 dots). Primary **“Continue”** / final **“Finish & go to dashboard”**. Secondary **“Back”**. Short copy: “Fans discover you through your profile—keep it real.” Flat UI, **no shadows**; match main app palette.

---

## 24. Track insights (artist per-track stats)

**Purpose:** Supports MVP visibility goals—**streams**, **downloads**, **likes** per track (success metrics §12)—without building charts-heavy analytics.

**Stitch prompt:**

Design **track insights** screen for a logged-in **artist** viewing **one** of their tracks. **Header:** back link, **track title**, small artwork. **KPI row:** three equal **stat blocks** with large numbers: **Streams**, **Downloads**, **Likes** (labels + icons). Optional simple **bar or line chart** placeholder “Last 7 days” (lightweight—if too busy, use numbers only). **Actions:** **Edit track**, **Share** (copy public URL), **View on site** (opens public track page). Note text: “Numbers update as listeners play and download.” **No shadows**; bordered stat blocks only.

---

## 25. Admin login

**Purpose:** Separate entry for **platform operators**; supports secure authentication (architecture §7) without exposing admin on public home.

**Stitch prompt:**

Design a **dedicated admin login** page: neutral dark or light gray background (distinct from consumer branding but related). Fields: **admin email**, **password**, **Sign in** button. **No** public registration link. Small footer: “Staff only.” Show **failed login** error state. Optional **2FA code** field (optional second screen). **No shadows**; minimal, professional.

---

## 26. Admin dashboard (platform KPIs)

**Purpose:** Operational view of MVP **success metrics** §12: registered artists, upload volume, streams, downloads, engagement at a glance.

**Stitch prompt:**

Design **admin dashboard** with **left sidebar** (Dashboard, Users, Artists, Tracks, Genres) and main content. **Top row:** four **KPI cards**—**Registered artists**, **Total tracks**, **Streams (period)**, **Downloads (period)** with trend hint “vs last period” optional. **Second row:** simple **table or list** “Recent uploads” (track title, artist, date, status). **Third:** “Flags / pending review” count with link. Use **Admin UI variant** rules: dense, **no shadows**, flat cards with borders. Desktop-first layout with responsive collapse.

---

## 27. Admin users (listeners & artists)

**Purpose:** Inspect and manage **user accounts** (email/phone registration per MVP §5.1); disable abuse; see role.

**Stitch prompt:**

Design **admin users list** page: **filters** (role: All / Listener / Artist / Admin), **search** by email or phone. **Table columns:** User ID, **Email/phone** (masked partially), **Role**, **Status** (Active / Disabled), **Created**, **Actions** (View, Disable). **Pagination** at bottom. **Row click** opens user detail **drawer or subpage** with read-only profile summary and **Disable account** with confirmation. **No shadows**; striped or divided rows.

---

## 28. Admin artists (registered artists list)

**Purpose:** Aligns with metric **number of registered artists** and profile management oversight (MVP §5.1).

**Stitch prompt:**

Design **admin artists** page: **search** by artist name, filter by **genre**. **Table:** profile thumbnail, **Artist name**, **Genre**, **User contact** (masked), **Tracks count**, **Created**, **Actions** (View public profile, Open in users). Link to **Admin tracks** filtered by artist. Empty state. **No shadows.**

---

## 29. Admin tracks (catalog & moderation queue)

**Purpose:** **File validation**, catalog health, and visibility of **all uploads** (MVP §5.2)—supports takedowns without payment features.

**Stitch prompt:**

Design **admin tracks** list: **tabs** or filters: **All**, **Pending review**, **Published**, **Hidden**. **Search** by track or artist. **Columns:** artwork thumb, **Title**, **Artist**, **Genre**, **Status**, **Streams**, **Downloads**, **Uploaded**, **Actions** (Review, Hide, Delete). Bulk select optional. Emphasize **Pending review** badge count in sidebar or tab. **No shadows**; status as flat pills.

---

## 30. Admin track review (single track actions)

**Purpose:** Deep review of one upload: metadata, audio presence, moderation decision—implements **secure file handling** workflow (architecture §7).

**Stitch prompt:**

Design **admin track detail** page: **two columns** on desktop (stack on mobile). **Left:** large **artwork**, **audio player** (admin preview), **file info** (format, size, bitrate if shown). **Right:** **metadata** (title, artist, genre, description), **timestamps**, **stream/download counts**. **Actions:** **Approve** (if pending), **Hide from public**, **Delete** (destructive, confirm modal), **Edit metadata** (optional inline). **Audit note** textarea “Internal note” optional. **No shadows.**

---

## 31. Admin genres (taxonomy)

**Purpose:** Keeps **genre** filters and chips consistent across MVP §5.5 (genres, discovery)—administrative, not user-generated chaos.

**Stitch prompt:**

Design **admin genres** page: **list** of genres with **sort order** drag handle or up/down, **name**, **track count**, **Actions** (Edit, **Deactivate**). Button **“Add genre”** opens modal: name, optional description. Warn if deactivating genre with many tracks. Simple table; **no shadows.**

---

## Optional screens (if you add flows later)

- **Email/SMS verification** pending screen (“Check your messages”) — not required by MVP text; add if product adds verification.
- **Maintenance / offline** — optional for low-connectivity messaging.

---

## Copy-paste checklist for Stitch batches

1. Run or paste **Global design system prompt** once (include **Admin UI variant** when generating admin screens).  
2. Generate **Home**, **Track detail**, **Artist profile** first (define visual language).  
3. Generate **Login**, **Register**, **Artist onboarding (23)**, **Artist dashboard**, **Upload** for artist flow.  
4. Generate **Trending**, **Search results**, **Genres**, **Liked songs** for discovery.  
5. Generate **Track insights (24)**, **My tracks**, **Edit track** for artist analytics and management.  
6. Generate **Admin login (25)** through **Admin genres (31)** using dense admin layout.  
7. Generate **404**, **About**, **Account settings**, **Forgot/Reset password** for polish.

This list matches **registration, profiles, upload, streaming, downloads, trending, genres, search, likes, share, artist dashboard, mobile-first, low-data** from `mvp.md`, module boundaries in `architecture.md`, plus **artist onboarding and per-track insights** for creators and **admin** screens aligned with MVP **success metrics** and catalog operations.
