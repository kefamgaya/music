# System Architecture

This document describes the technical architecture for the web-based platform defined in `mvp.md`: promoting and distributing underground music in Tanzania with an **audio-first**, **low-data**, and **mobile-first** design.

## 1. Architectural Goals

| Goal | Implication |
|------|-------------|
| Low bandwidth | Compressed assets, efficient audio bitrates, pagination, minimal payloads on first paint |
| Audio-first | Dedicated storage and delivery path for audio; metadata separate from binary blobs |
| Simplicity | Server-rendered UI where it keeps operations clear; thin JSON APIs only where interactivity needs them |
| Security | Validated uploads, authenticated streams/downloads, hashed passwords, HTTPS |
| Scalability | Stateless application tier where possible; MySQL for relational data; filesystem or object storage for files |

## 2. High-Level View

The system follows a **three-tier** model: presentation (browser), application (PHP), and data (MySQL + file storage).

```mermaid
flowchart TB
  subgraph clients["Clients"]
    B[Browser / Mobile Web]
  end

  subgraph edge["Edge"]
    WS[Web Server e.g. Nginx or Apache]
  end

  subgraph app["Application Tier PHP"]
    R[HTTP Router / Front Controller]
    AUTH[Auth and Sessions]
    CAT[Catalog and Metadata]
    UP[Upload and Processing]
    STR[Streaming and Downloads]
    ENG[Engagement Likes and Shares]
    DISC[Discovery Trending and Search]
  end

  subgraph data["Data Tier"]
    DB[(MySQL)]
    FS[Audio File Storage]
  end

  B --> WS
  WS --> R
  R --> AUTH
  R --> CAT
  R --> UP
  R --> STR
  R --> ENG
  R --> DISC
  AUTH --> DB
  CAT --> DB
  UP --> DB
  UP --> FS
  STR --> DB
  STR --> FS
  ENG --> DB
  DISC --> DB
```

## 3. Presentation Layer

- **Technologies:** HTML, CSS, JavaScript.
- **Responsibilities:** Layout and navigation, forms (registration, login, upload), audio player UI, lists and search results, share actions (e.g. Web Share API or pre-filled WhatsApp links).
- **Constraints:** Mobile-first responsive layout; avoid heavy client frameworks unless the team standardizes on one later; progressive enhancement for slow networks.

Server responses can mix **full page renders** (PHP templates) with **small JSON endpoints** for actions such as like/unlike or infinite scroll, to keep the MVP maintainable.

## 4. Application Layer (PHP)

Organize code by **feature modules** with a single **front controller** (e.g. `public/index.php`) that routes requests to handlers or controllers. Shared cross-cutting concerns live in a small **core** layer.

Suggested logical modules mapped to MVP features:

| Module | Responsibility |
|--------|----------------|
| **Auth** | Artist/admin registration, login, logout, session management, password hashing |
| **Profile** | Artist profile CRUD (name, biography, genre, image) |
| **Catalog** | Track metadata CRUD; association to artist; genre tags |
| **Upload** | MP3 validation (type, size), virus scanning if policy requires, storage path assignment, optional transcoding/compression job hook |
| **Streaming** | Authorized range requests for audio files; correct `Content-Type` and caching headers; bitrate policy enforced at encode or serve time |
| **Download** | Same file source as stream; increment download counter; optional separate “download quality” if introduced later |
| **Engagement** | Likes/favorites; idempotent operations per user and track |
| **Discovery** | Trending (aggregates of streams and downloads), new releases, popular, genre filters, search (artists and tracks) |
| **Share** | Generate canonical track URLs for social sharing; Open Graph meta tags on public track pages |

**Session model:** PHP sessions (file or Redis in production) for artists/admins. Public listeners do not need accounts for browsing, streaming, or downloading published tracks.

## 5. Data Layer

### 5.1 Relational Database (MySQL)

Store **normalized** entities for users, artist profiles, tracks, genres, and metrics. Example conceptual entities (names are illustrative; implement with migrations):

- **users** — credentials, contact (email/phone), role (artist/admin; listener accounts are not required for public use).
- **artist_profiles** — bio, display name, genre, profile image path, link to user.
- **tracks** — title, description, genre, file path or storage key, duration, status, created_at, FK to artist.
- **stream_events** or **stream_counts** — either append-only events for analytics or rolled-up counters per track (and optional daily buckets for trending).
- **download_events** or **download_counts** — same pattern as streams for trending and stats.
- **likes** — user id, track id, unique constraint.
- **sessions** — if using database-backed sessions (optional).

**Trending:** Compute using scheduled jobs (cron) or on-read aggregates with indexes on time windows, depending on volume. MVP can use simple counters updated on stream/download plus periodic recalculation for “trending score.”

### 5.2 File Storage

- **Audio:** Store uploaded MP3 (and any derived compressed assets) **outside** the web root or behind non-guessable paths; serve only through PHP or internal redirects after authorization checks, or via signed short-lived URLs if you add object storage later.
- **Images:** Profile and cover art with size limits and image type validation.
- **Backups:** Regular DB backups and file storage backups; document restore procedure.

## 6. Key Request Flows

### 6.1 Upload Flow

1. Authenticated artist submits multipart form with MP3 and metadata.
2. PHP validates file and fields; persists metadata in MySQL; moves file to storage; optionally queues compression.
3. Response redirects to dashboard or track page.

### 6.2 Streaming Flow

1. Client requests track play URL (page embed or API).
2. Application checks visibility rules (public vs restricted).
3. Server responds with **HTTP range** support for seeking and efficient buffering; sets cache headers appropriate for authenticated vs public content.

### 6.3 Download Flow

1. User requests download; same authorization as stream unless downloads are gated.
2. Increment download counter (transactionally or with acceptable eventual consistency).
3. Deliver file with `Content-Disposition: attachment` and compressed variant if offered.

## 7. Security Architecture

- **Transport:** TLS (HTTPS) in production.
- **Passwords:** Strong hashing (e.g. `password_hash` with bcrypt/argon2).
- **Uploads:** Whitelist MIME/extension, max size, store outside executable paths; optional async scanning.
- **Sessions:** Secure and HttpOnly cookies; CSRF tokens on state-changing forms.
- **Authorization:** Every mutating and paid-resource action checks ownership or role (artist owns track).
- **Rate limiting:** On login, upload, and stream endpoints to reduce abuse (web server or application middleware).

## 8. Non-Functional Design

| Requirement | Approach |
|-------------|----------|
| Performance | DB indexes on search and FK columns; pagination; gzip/brotli for text assets; efficient SQL for trending |
| Low data | Audio bitrate caps; single compressed format for mobile; lazy-load non-critical UI |
| Scalability | Horizontal scaling of PHP app servers behind a load balancer; shared session store; MySQL replication or managed DB as load grows |
| Observability | Application logging, error tracking, basic request metrics |

## 9. Deployment Topology (Reference)

Typical production layout:

- **Reverse proxy** (e.g. Nginx) terminating TLS, serving static CSS/JS/images, forwarding PHP to **PHP-FPM**.
- **Application** instances running the same codebase.
- **MySQL** on a dedicated host or managed service.
- **Disk or object storage** for audio and images accessible to all app instances.

Staging and production should mirror each other with smaller resources on staging.

## 10. Out of Scope for This Architecture (MVP)

Aligned with `mvp.md`: no payment gateway, no recommendation ML pipeline, no native apps, no full social graph (followers/messaging). These would add new services or modules in later phases.

## 11. Suggested Repository Layout (Reference)

Illustrative folder structure for implementation:

```text
public/                 # Web root: index.php, assets, uploaded static cache if any
src/
  Config/
  Core/                 # Router, DB bootstrap, helpers
  Modules/
    Auth/
    Profile/
    Catalog/
    Upload/
    Stream/
    Download/
    Engagement/
    Discovery/
storage/
  audio/                # Outside public read by default
  images/
var/                    # Logs, cache, locks (not in VCS)
```

## 12. Traceability to MVP

| MVP area | Architecture anchor |
|----------|---------------------|
| Registration and profiles | Auth + Profile modules; `users` / `artist_profiles` |
| Audio upload and metadata | Upload + Catalog; `tracks` + file storage |
| Low-data streaming | Stream module; bitrate and range requests |
| Downloads and counts | Download module; counters in DB |
| Trending and search | Discovery module; indexes and aggregates |
| Likes and shares | Engagement module; share URLs and OG tags |
| Localized, mobile-first UI | Presentation layer practices |

This document should evolve with implementation: update schema names, routing style, and deployment details when concrete technology choices are locked.
