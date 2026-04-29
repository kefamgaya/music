"use strict";

var PUBLIC_PLAYER_STORAGE_KEY = "local-bongo-public-player";
var PUBLIC_PLAYER = {
  audio: null,
  currentTrack: null,
  queue: [],
  queueKey: "",
  index: -1,
  initialized: false
};
var PUBLIC_QUEUES = {};
var PUBLIC_QUEUE_COUNTER = 0;

function pubFetch(action, params) {
  var url = new URL("/api/public-data", window.location.origin);
  url.searchParams.set("action", action);
  Object.keys(params || {}).forEach(function (key) {
    if (params[key] !== undefined && params[key] !== null && params[key] !== "") {
      url.searchParams.set(key, String(params[key]));
    }
  });
  return fetch(url.toString(), { credentials: "same-origin", headers: { "Accept": "application/json" } }).then(function (r) {
    if (!r.ok) {
      throw new Error("Request failed with status " + r.status);
    }
    return r.json();
  });
}

function fmt(n) {
  return Number(n || 0).toLocaleString();
}

function esc(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

var PUBLIC_ICON_PATHS = {
  home: "<path d='M3.5 11.5 12 4l8.5 7.5'/><path d='M5.5 10.5V20h13v-9.5'/><path d='M9.5 20v-5h5v5'/>",
  search: "<path d='M10.8 18.1a7.3 7.3 0 1 1 0-14.6 7.3 7.3 0 0 1 0 14.6Z'/><path d='m16.2 16.2 4.3 4.3'/>",
  library: "<path d='M5 5.5h11.5A2.5 2.5 0 0 1 19 8v11.5H7.5A2.5 2.5 0 0 1 5 17V5.5Z'/><path d='M8.5 8.5h7'/><path d='M8.5 12h7'/><path d='M8.5 15.5H13'/>",
  genre: "<path d='M4.5 5.5h6v6h-6z'/><path d='M13.5 5.5h6v6h-6z'/><path d='M4.5 14.5h6v6h-6z'/><path d='M13.5 14.5h6v6h-6z'/>",
  profile: "<path d='M12 11.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z'/><path d='M5 20.5c.8-4 3.4-6 7-6s6.2 2 7 6'/>"
};

function publicHugeIcon(name, extraClass) {
  var paths = PUBLIC_ICON_PATHS[name] || PUBLIC_ICON_PATHS.home;
  return "<svg class='hgi hgi-stroke hgi-" + name + (extraClass ? " " + extraClass : "") + "' width='20' height='20' viewBox='0 0 24 24' fill='none' aria-hidden='true' stroke='currentColor' stroke-width='1.7' stroke-linecap='round' stroke-linejoin='round'>" + paths + "</svg>";
}

function coverArtMarkup(track, className) {
  var classes = className || "w-full h-full rounded-[4px] object-cover";
  if (track && track.cover_url) {
    return "<img class='" + classes + "' src='" + esc(track.cover_url) + "' alt='Track cover'/>";
  }
  return "<div class='" + classes + " bg-gradient-to-br from-[#1cb853]/35 via-[#131313] to-[#0fe3ff]/15'></div>";
}

function artistImageMarkup(artist, className) {
  var classes = className || "w-full h-full object-cover";
  if (artist && artist.profile_image_url) {
    return "<img class='" + classes + "' src='" + esc(artist.profile_image_url) + "' alt='Artist image'/>";
  }
  return "<div class='" + classes + " bg-gradient-to-br from-primary/30 via-[#131313] to-[#0fe3ff]/12'></div>";
}

function pageName() {
  return document.body && document.body.getAttribute("data-page");
}

function pageTitle() {
  return document.body && document.body.getAttribute("data-title") || "Local Bongo";
}

function makeQueueKey(prefix, tracks) {
  PUBLIC_QUEUE_COUNTER += 1;
  var key = prefix + "-" + PUBLIC_QUEUE_COUNTER;
  PUBLIC_QUEUES[key] = (tracks || []).slice();
  return key;
}

function playerMarkup() {
  return ""
    + "<section id='global-public-player' class='fixed bottom-0 left-0 hidden w-full z-50 md:flex justify-between items-center px-6 h-24 bg-[#131313]/90 backdrop-blur-2xl border-t border-white/5'>"
    + "<div class='flex items-center gap-4 w-1/3 min-w-0'>"
    + "<div class='w-14 h-14 rounded-lg overflow-hidden bg-gradient-to-br from-primary/30 to-[#0fe3ff]/10' id='global-player-cover'></div>"
    + "<div class='flex flex-col min-w-0'>"
    + "<span class='text-sm font-bold text-white font-body truncate max-w-[180px]' id='global-player-title'></span>"
    + "<span class='text-[10px] text-[#adaaaa] font-medium font-body truncate' id='global-player-artist'></span>"
    + "</div>"
    + "<button class='material-symbols-outlined text-primary text-lg cursor-pointer ml-2' data-player-action='favorite' type='button' style=\"font-variation-settings: 'FILL' 1;\">favorite</button>"
    + "</div>"
    + "<div class='flex flex-col items-center gap-2 w-1/3'>"
    + "<div class='flex items-center gap-6'>"
    + "<button class='material-symbols-outlined text-[#adaaaa] hover:text-white cursor-pointer' data-player-action='prev' type='button'>skip_previous</button>"
    + "<button class='h-10 w-10 rounded-full bg-white flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer brightness-110' data-player-action='toggle' type='button'>"
    + "<span class='material-symbols-outlined text-black text-3xl' id='global-player-toggle-icon' style=\"font-variation-settings: 'FILL' 1;\">play_arrow</span>"
    + "</button>"
    + "<button class='material-symbols-outlined text-[#adaaaa] hover:text-white cursor-pointer' data-player-action='next' type='button'>skip_next</button>"
    + "</div>"
    + "<div class='flex items-center gap-2 w-full max-w-md'>"
    + "<span class='text-[10px] text-[#adaaaa] w-10 text-right' id='global-player-current-time'>0:00</span>"
    + "<input id='global-player-progress' class='flex-1 accent-primary' min='0' max='100' step='1' type='range' value='0'/>"
    + "<span class='text-[10px] text-[#adaaaa] w-10' id='global-player-duration'>0:00</span>"
    + "</div>"
    + "</div>"
    + "<div class='flex items-center justify-end gap-4 w-1/3'>"
    + "<a class='material-symbols-outlined text-[#adaaaa] hover:text-white cursor-pointer' data-icon='queue_music' href='/trending-tracks'>queue_music</a>"
    + "<a class='material-symbols-outlined text-[#adaaaa] hover:text-white cursor-pointer' data-icon='devices' href='/public-stream'>devices</a>"
    + "<div class='flex items-center gap-2'>"
    + "<span class='material-symbols-outlined text-[#adaaaa]' data-icon='volume_up'>volume_up</span>"
    + "<input id='global-player-volume' class='w-24 accent-primary' min='0' max='1' step='0.05' type='range' value='1'/>"
    + "</div>"
    + "</div>"
    + "</section>"
    + "<audio id='global-public-audio' preload='metadata'></audio>";
}

function mobileNavMarkup() {
  return ""
    + "<nav class='md:hidden fixed bottom-0 left-0 w-full z-50 flex justify-between items-center px-6 bg-[#131313]/95 backdrop-blur-xl h-16 border-t border-white/5'>"
    + "<a class='flex flex-col items-center gap-1 flex-1 text-primary' href='/'>" + publicHugeIcon("home") + "<span class='text-[10px]'>Home</span></a>"
    + "<a class='flex flex-col items-center gap-1 flex-1 text-[#adaaaa]' href='/search-results'>" + publicHugeIcon("search") + "<span class='text-[10px]'>Explore</span></a>"
    + "<a class='flex flex-col items-center gap-1 flex-1 text-[#adaaaa]' href='/liked-songs-favorites'>" + publicHugeIcon("library") + "<span class='text-[10px]'>Library</span></a>"
    + "<a class='flex flex-col items-center gap-1 flex-1 text-[#adaaaa]' href='/public-artist-profile'>" + publicHugeIcon("profile") + "<span class='text-[10px]'>Profile</span></a>"
    + "</nav>";
}

function sharedSidebarMarkup() {
  return ""
    + "<aside class='h-screen w-64 fixed left-0 top-0 bg-[#0e0e0e] hidden md:flex flex-col gap-2 p-4 z-40'>"
    + "<div class='mb-8 px-2'><h1 class='text-lg font-bold text-white font-headline tracking-tighter'>Local Bongo</h1><p class='text-[10px] text-on-surface-variant font-medium tracking-widest uppercase'>Underground TZ</p></div>"
    + "<nav class='flex flex-col gap-1'>"
    + "<a class='flex items-center gap-4 px-4 py-3 text-[#adaaaa] hover:bg-[#1a1a1a] hover:text-white rounded-lg transition-all font-label text-sm font-medium' href='/'>" + publicHugeIcon("home") + "Home</a>"
    + "<a class='flex items-center gap-4 px-4 py-3 text-[#adaaaa] hover:bg-[#1a1a1a] hover:text-white rounded-lg transition-all font-label text-sm font-medium' href='/search-results'>" + publicHugeIcon("search") + "Search</a>"
    + "<a class='flex items-center gap-4 px-4 py-3 text-[#adaaaa] hover:bg-[#1a1a1a] hover:text-white rounded-lg transition-all font-label text-sm font-medium' href='/liked-songs-favorites'>" + publicHugeIcon("library") + "Library</a>"
    + "<a class='flex items-center gap-4 px-4 py-3 text-[#adaaaa] hover:bg-[#1a1a1a] hover:text-white rounded-lg transition-all font-label text-sm font-medium' href='/genres-directory'>" + publicHugeIcon("genre") + "Genres</a>"
    + "</nav>"
    + "<div class='mt-auto p-4 rounded-xl bg-surface-container-low border border-white/5'><p class='text-xs font-bold text-primary mb-1'>Built for the Underground.</p><p class='text-[10px] text-on-surface-variant leading-relaxed'>Low Data. No Video.<br/>Imejengwa kwa ajili ya Msanii.</p></div>"
    + "</aside>";
}

function sharedHeaderMarkup(title, subtitle, searchValue) {
  return ""
    + "<header class='sticky top-0 z-40 border-b border-white/5 bg-[#0e0e0e]/92 backdrop-blur-xl'>"
    + "<div class='flex flex-col gap-4 px-8 py-5 md:flex-row md:items-center md:justify-between'>"
    + "<div><p class='text-[10px] font-bold uppercase tracking-[0.35em] text-primary'>Built for the Underground</p><h2 class='mt-2 text-2xl font-extrabold tracking-tight text-white font-headline'>" + esc(title) + "</h2>"
    + (subtitle ? ("<p class='mt-1 text-sm text-on-surface-variant'>" + esc(subtitle) + "</p>") : "")
    + "</div>"
    + "<div class='flex flex-col gap-3 md:items-end'>"
    + "<form class='relative w-full md:w-[340px]' data-public-search-form='true'>"
    + "<span class='material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-lg' data-icon='search'>search</span>"
    + "<input class='w-full bg-surface-variant border border-white/5 rounded-full py-2.5 pl-10 pr-4 text-sm focus:ring-1 focus:ring-primary text-on-surface placeholder:text-on-surface-variant font-body' name='q' placeholder='Search tracks, artists...' type='text' value='" + esc(searchValue || "") + "'/>"
    + "</form>"
    + "<nav class='flex flex-wrap gap-5 text-sm font-bold text-on-surface-variant'>"
    + "<a class='hover:text-white transition-colors' href='/'>Discover</a>"
    + "<a class='hover:text-white transition-colors' href='/trending-tracks'>Trending</a>"
    + "<a class='hover:text-white transition-colors' href='/new-releases'>New Releases</a>"
    + "<a class='hover:text-white transition-colors' href='/popular-tracks'>Popular</a>"
    + "<a class='hover:text-white transition-colors' href='/genres-directory'>Genres</a>"
    + "</nav></div></div></header>";
}

function mountSharedPublicShell(title, subtitle, searchValue) {
  document.body.className = "bg-background text-on-surface";
  document.body.innerHTML = ""
    + sharedSidebarMarkup()
    + "<main class='md:ml-64 min-h-screen pb-32'>"
    + sharedHeaderMarkup(title, subtitle, searchValue)
    + "<section id='public-page-content' class='px-8 pt-6 md:pt-8'></section>"
    + "</main>"
    + playerMarkup()
    + mobileNavMarkup();
}

function formatTime(seconds) {
  var n = Math.floor(Number(seconds) || 0);
  var mins = Math.floor(n / 60);
  var secs = n % 60;
  return mins + ":" + String(secs).padStart(2, "0");
}

function savePlayerState() {
  if (!PUBLIC_PLAYER.currentTrack) {
    window.localStorage.removeItem(PUBLIC_PLAYER_STORAGE_KEY);
    return;
  }
  window.localStorage.setItem(PUBLIC_PLAYER_STORAGE_KEY, JSON.stringify({
    currentTrack: PUBLIC_PLAYER.currentTrack,
    queue: PUBLIC_PLAYER.queue,
    index: PUBLIC_PLAYER.index,
    currentTime: PUBLIC_PLAYER.audio ? PUBLIC_PLAYER.audio.currentTime : 0,
    paused: PUBLIC_PLAYER.audio ? PUBLIC_PLAYER.audio.paused : true
  }));
}

function updatePlayerChrome() {
  var bar = document.getElementById("global-public-player");
  if (!bar) {
    return;
  }
  if (!PUBLIC_PLAYER.currentTrack) {
    bar.classList.add("hidden");
    return;
  }
  bar.classList.remove("hidden");
  var playerCover = document.getElementById("global-player-cover");
  document.getElementById("global-player-title").textContent = PUBLIC_PLAYER.currentTrack.title || "Untitled";
  document.getElementById("global-player-artist").textContent = PUBLIC_PLAYER.currentTrack.stage_name || "Unknown Artist";
  document.getElementById("global-player-toggle-icon").textContent = PUBLIC_PLAYER.audio && !PUBLIC_PLAYER.audio.paused ? "pause" : "play_arrow";
  if (playerCover) {
    playerCover.innerHTML = coverArtMarkup(PUBLIC_PLAYER.currentTrack, "w-full h-full object-cover");
  }

  var duration = PUBLIC_PLAYER.audio && isFinite(PUBLIC_PLAYER.audio.duration) ? PUBLIC_PLAYER.audio.duration : 0;
  var current = PUBLIC_PLAYER.audio ? PUBLIC_PLAYER.audio.currentTime : 0;
  document.getElementById("global-player-current-time").textContent = formatTime(current);
  document.getElementById("global-player-duration").textContent = formatTime(duration);
  var progress = document.getElementById("global-player-progress");
  progress.value = duration > 0 ? Math.round((current / duration) * 100) : 0;
  document.getElementById("global-player-volume").value = PUBLIC_PLAYER.audio ? PUBLIC_PLAYER.audio.volume : 1;
}

function ensurePlayer() {
  if (PUBLIC_PLAYER.initialized) {
    updatePlayerChrome();
    return;
  }
  PUBLIC_PLAYER.audio = document.getElementById("global-public-audio") || new Audio();
  PUBLIC_PLAYER.audio.preload = "metadata";
  PUBLIC_PLAYER.audio.addEventListener("timeupdate", updatePlayerChrome);
  PUBLIC_PLAYER.audio.addEventListener("loadedmetadata", updatePlayerChrome);
  PUBLIC_PLAYER.audio.addEventListener("play", function () {
    updatePlayerChrome();
    savePlayerState();
  });
  PUBLIC_PLAYER.audio.addEventListener("pause", function () {
    updatePlayerChrome();
    savePlayerState();
  });
  PUBLIC_PLAYER.audio.addEventListener("ended", function () {
    playRelativeTrack(1);
  });
  PUBLIC_PLAYER.initialized = true;

  var raw = window.localStorage.getItem(PUBLIC_PLAYER_STORAGE_KEY);
  if (raw) {
    try {
      var saved = JSON.parse(raw);
      PUBLIC_PLAYER.currentTrack = saved.currentTrack || null;
      PUBLIC_PLAYER.queue = saved.queue || [];
      PUBLIC_PLAYER.index = typeof saved.index === "number" ? saved.index : -1;
      if (PUBLIC_PLAYER.currentTrack && PUBLIC_PLAYER.currentTrack.stream_url) {
        PUBLIC_PLAYER.audio.src = PUBLIC_PLAYER.currentTrack.stream_url;
        PUBLIC_PLAYER.audio.currentTime = Number(saved.currentTime || 0);
      }
    } catch (err) {
      window.localStorage.removeItem(PUBLIC_PLAYER_STORAGE_KEY);
    }
  }
  updatePlayerChrome();
}

function activateTrack(track, queue, autoPlay) {
  ensurePlayer();
  PUBLIC_PLAYER.currentTrack = track;
  PUBLIC_PLAYER.queue = (queue || [track]).slice();
  PUBLIC_PLAYER.index = PUBLIC_PLAYER.queue.findIndex(function (item) {
    return String(item.id) === String(track.id);
  });
  if (PUBLIC_PLAYER.index < 0) {
    PUBLIC_PLAYER.index = 0;
  }
  PUBLIC_PLAYER.audio.src = track.stream_url || ("/api/stream?track_id=" + track.id);
  updatePlayerChrome();
  savePlayerState();
  if (autoPlay) {
    PUBLIC_PLAYER.audio.play().catch(function () {});
  }
}

function playRelativeTrack(direction) {
  if (!PUBLIC_PLAYER.queue.length) {
    return;
  }
  var nextIndex = PUBLIC_PLAYER.index + direction;
  if (nextIndex < 0) {
    nextIndex = PUBLIC_PLAYER.queue.length - 1;
  }
  if (nextIndex >= PUBLIC_PLAYER.queue.length) {
    nextIndex = 0;
  }
  activateTrack(PUBLIC_PLAYER.queue[nextIndex], PUBLIC_PLAYER.queue, true);
}

function trackActionMarkup(track, queueKey) {
  return ""
    + "<div class='mt-4 flex flex-wrap gap-2'>"
    + "<button class='rounded-full bg-primary px-4 py-2 text-xs font-bold text-on-primary-container' data-play-track-id='" + esc(track.id) + "' data-queue-key='" + esc(queueKey) + "' type='button'>Play</button>"
    + "<a class='rounded-full border border-white/10 px-4 py-2 text-xs font-bold text-white' href='/track-detail-now-playing?track_id=" + esc(track.id) + "'>Details</a>"
    + "<a class='rounded-full border border-white/10 px-4 py-2 text-xs font-bold text-white' href='" + esc(track.download_url || ("/api/download?track_id=" + track.id)) + "'>Download</a>"
    + "</div>";
}

function renderTrackCards(root, tracks, prefix) {
  if (!root) {
    return;
  }
  if (!tracks || !tracks.length) {
    root.innerHTML = "<p class='text-sm text-on-surface-variant'>No tracks found yet.</p>";
    return;
  }
  var queueKey = makeQueueKey(prefix, tracks);
  root.innerHTML = tracks.map(function (track) {
    return ""
      + "<article class='group bg-surface-container-low p-4 rounded-xl hover:bg-surface-variant transition-all duration-300'>"
      + "<div class='relative aspect-square mb-4 rounded-lg overflow-hidden'>"
      + coverArtMarkup(track)
      + "<div class='absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity'>"
      + "<button class='material-symbols-outlined text-primary text-5xl' data-play-track-id='" + esc(track.id) + "' data-queue-key='" + esc(queueKey) + "' type='button' style=\"font-variation-settings: 'FILL' 1;\">play_circle</button>"
      + "</div></div>"
      + "<h3 class='font-bold text-on-surface truncate'>" + esc(track.title || "Untitled") + "</h3>"
      + "<p class='text-sm text-on-surface-variant truncate'>" + esc(track.stage_name || "Unknown Artist") + "</p>"
      + "<div class='mt-3 text-[11px] text-on-surface-variant'>" + fmt(track.stream_count) + " streams • " + fmt(track.download_count) + " downloads</div>"
      + trackActionMarkup(track, queueKey)
      + "</article>";
  }).join("");
}

function renderTrackRows(root, tracks, prefix) {
  if (!root) {
    return;
  }
  if (!tracks || !tracks.length) {
    root.innerHTML = "<p class='text-sm text-on-surface-variant'>No tracks found yet.</p>";
    return;
  }
  var queueKey = makeQueueKey(prefix, tracks);
  root.innerHTML = tracks.map(function (track) {
    return ""
      + "<article class='group flex items-center gap-4 p-3 rounded-lg hover:bg-surface-variant/50 transition-colors border-b border-white/5'>"
      + "<div class='w-12 h-12 rounded overflow-hidden relative shrink-0'>" + coverArtMarkup(track, "w-full h-full object-cover") + "</div>"
      + "<div class='min-w-0 flex-1'><h4 class='font-bold text-sm truncate'>" + esc(track.title || "Untitled") + "</h4><p class='text-xs text-on-surface-variant truncate'>" + esc(track.stage_name || "Unknown Artist") + "</p></div>"
      + "<div class='hidden sm:block text-[11px] text-on-surface-variant'>" + fmt(track.download_count) + " downloads</div>"
      + "<button class='material-symbols-outlined text-white text-xl' data-play-track-id='" + esc(track.id) + "' data-queue-key='" + esc(queueKey) + "' type='button' style=\"font-variation-settings: 'FILL' 1;\">play_arrow</button>"
      + "</article>";
  }).join("");
}

function renderPopularRows(root, tracks, prefix) {
  if (!root) {
    return;
  }
  if (!tracks || !tracks.length) {
    root.innerHTML = "<p class='text-sm text-on-surface-variant'>No popular tracks found yet.</p>";
    return;
  }
  var queueKey = makeQueueKey(prefix, tracks);
  root.innerHTML = tracks.map(function (track) {
    return ""
      + "<article class='group flex items-center gap-4 rounded-xl bg-surface-container-low p-4 hover:bg-surface-variant transition-colors'>"
      + "<div class='h-14 w-14 rounded-lg overflow-hidden bg-gradient-to-br from-primary/30 to-[#0fe3ff]/10'>" + coverArtMarkup(track, "w-full h-full object-cover") + "</div>"
      + "<div class='min-w-0 flex-1'><div class='truncate text-sm font-bold text-white'>" + esc(track.title || "Untitled") + "</div><div class='truncate text-xs text-on-surface-variant'>" + esc(track.stage_name || "Unknown Artist") + "</div><div class='mt-2 text-[11px] text-primary'>" + fmt(track.stream_count) + " streams • " + fmt(track.download_count) + " downloads</div></div>"
      + "<button class='material-symbols-outlined text-on-surface-variant group-hover:text-white' data-play-track-id='" + esc(track.id) + "' data-queue-key='" + esc(queueKey) + "' type='button'>play_arrow</button>"
      + "</article>";
  }).join("");
}

function renderGenresGrid(root, genres) {
  if (!genres || !genres.length) {
    root.innerHTML = "<p class='text-sm text-on-surface-variant'>No genres found.</p>";
    return;
  }
  root.innerHTML = "<div class='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6'>" + genres.map(function (genre) {
    return ""
      + "<a class='group relative bg-surface-container-low p-6 rounded-xl hover:bg-surface-variant transition-all duration-300' href='/genre-detail?slug=" + encodeURIComponent(genre.slug) + "'>"
      + "<div class='flex items-start justify-between mb-10'><span class='text-[10px] uppercase tracking-[0.3em] font-bold text-primary'>Catalog</span><span class='material-symbols-outlined text-on-surface-variant group-hover:text-white'>arrow_outward</span></div>"
      + "<h3 class='text-3xl font-black font-headline tracking-tight text-white mb-1'>" + esc(genre.name) + "</h3>"
      + "<p class='text-xs text-on-surface-variant uppercase tracking-widest'>" + fmt(genre.track_count) + " Tracks</p>"
      + "</a>";
  }).join("") + "</div>";
}

function renderTopArtistsGrid(root, artists) {
  if (!root) {
    return;
  }
  if (!artists || !artists.length) {
    root.innerHTML = "<p class='text-sm text-on-surface-variant'>No artists found yet.</p>";
    return;
  }
  root.innerHTML = artists.map(function (artist) {
    return ""
      + "<a class='group rounded-2xl bg-surface-container-low p-4 hover:bg-surface-variant transition-all duration-300' href='/public-artist-profile?artist_id=" + esc(artist.artist_id) + "'>"
      + "<div class='mb-4 aspect-square overflow-hidden rounded-xl'>" + artistImageMarkup(artist, "w-full h-full object-cover") + "</div>"
      + "<h3 class='truncate text-lg font-black font-headline tracking-tight text-white'>" + esc(artist.stage_name || "Unknown Artist") + "</h3>"
      + "<p class='mt-1 text-xs uppercase tracking-[0.2em] text-on-surface-variant'>" + fmt(artist.published_tracks) + " tracks</p>"
      + "<p class='mt-3 text-xs text-primary'>" + fmt(artist.total_streams) + " streams • " + fmt(artist.total_downloads) + " downloads</p>"
      + "</a>";
  }).join("");
}

function renderArtistHero(root, artist, tracks) {
  if (!artist) {
    root.innerHTML = "<p class='text-sm text-on-surface-variant'>Artist not found.</p>";
    return;
  }
  root.innerHTML = ""
    + "<section class='rounded-[28px] border border-white/5 bg-gradient-to-br from-[#1cb853]/20 via-[#0e0e0e] to-transparent p-8 md:p-10'>"
    + "<div class='flex flex-col md:flex-row md:items-end gap-8'>"
    + "<div class='w-32 h-32 md:w-44 md:h-44 overflow-hidden rounded-full bg-gradient-to-br from-primary/30 to-[#0fe3ff]/10 shrink-0'>" + artistImageMarkup(artist, "w-full h-full object-cover") + "</div>"
    + "<div class='min-w-0 flex-1'>"
    + "<p class='text-[10px] uppercase tracking-[0.3em] text-primary'>Public artist</p>"
    + "<h1 class='mt-3 text-5xl md:text-7xl font-black font-headline tracking-tighter text-white'>" + esc(artist.stage_name || "Unknown Artist") + "</h1>"
    + "<p class='mt-4 max-w-3xl text-on-surface-variant'>" + esc(artist.bio || artist.genre_summary || "Independent artist profile from the live catalog.") + "</p>"
    + "<div class='mt-5 text-sm text-primary'>" + fmt((tracks || []).length) + " published tracks</div>"
    + "</div></div></section>"
    + "<section class='mt-10'><h2 class='text-2xl font-extrabold font-headline tracking-tight mb-6'>Tracks</h2><div id='artist-track-list'></div></section>";
  renderTrackRows(document.getElementById("artist-track-list"), tracks || [], "artist");
}

function renderTrackDetail(root, track) {
  if (!track) {
    root.innerHTML = "<p class='text-sm text-on-surface-variant'>Track not found.</p>";
    return;
  }
  var queueKey = makeQueueKey("detail", [track]);
  root.innerHTML = ""
    + "<section class='grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-10 items-start'>"
    + "<div class='aspect-square overflow-hidden rounded-2xl bg-gradient-to-br from-primary/30 via-[#131313] to-[#0fe3ff]/10'>" + coverArtMarkup(track, "w-full h-full object-cover") + "</div>"
    + "<div>"
    + "<p class='text-[10px] uppercase tracking-[0.35em] text-primary'>Now playing</p>"
    + "<h1 class='mt-4 text-5xl md:text-7xl font-black font-headline tracking-tighter'>" + esc(track.title || "Untitled") + "</h1>"
    + "<p class='mt-4 text-lg text-on-surface-variant'>" + esc(track.stage_name || "Unknown Artist") + " • " + esc(track.genre_name || "Uncategorized") + "</p>"
    + "<p class='mt-5 max-w-2xl text-on-surface-variant'>" + esc(track.description || "Live track detail from the catalog.") + "</p>"
    + "<div class='mt-6 text-sm text-primary'>" + fmt(track.stream_count) + " streams • " + fmt(track.download_count) + " downloads</div>"
    + trackActionMarkup(track, queueKey)
    + "</div></section>";
}

function renderAboutPage(root) {
  root.innerHTML = ""
    + "<section class='max-w-5xl mx-auto'>"
    + "<header class='mb-14'>"
    + "<p class='text-[10px] uppercase tracking-[0.35em] text-primary'>Mission</p>"
    + "<h1 class='mt-4 text-6xl md:text-8xl font-black font-headline tracking-tighter leading-none'>SOUND OVER <span class='text-primary'>SPECTACLE.</span></h1>"
    + "<p class='mt-6 max-w-3xl text-lg text-on-surface-variant'>We are building Local Bongo: an audio-first sanctuary for the voices defining the Tanzanian underground.</p>"
    + "</header>"
    + "<div class='aspect-[21/9] rounded-2xl bg-gradient-to-br from-primary/15 via-[#131313] to-[#0fe3ff]/10 mb-16'></div>"
    + "<div class='grid gap-10 md:grid-cols-2'>"
    + "<article class='rounded-2xl border border-white/5 bg-surface-container-low p-6'><h2 class='text-2xl font-headline font-black tracking-tight'>Why we built this</h2><p class='mt-4 text-on-surface-variant leading-7'>Streaming should work on low bandwidth, discovery should stay open to the public, and artists should not need video-first platforms to be heard.</p></article>"
    + "<article class='rounded-2xl border border-white/5 bg-surface-container-low p-6'><h2 class='text-2xl font-headline font-black tracking-tight'>What matters here</h2><p class='mt-4 text-on-surface-variant leading-7'>Low data delivery, direct artist publishing, public listening, downloadable tracks, and a cleaner path between underground talent and fans.</p></article>"
    + "</div></section>";
}

function renderShellPage(title, subtitle, builder) {
  mountSharedPublicShell(title, subtitle, new URLSearchParams(window.location.search).get("q") || "");
  ensurePlayer();
  builder(document.getElementById("public-page-content"));
  updatePlayerChrome();
}

function wireSearchForm() {
  var form = document.querySelector("[data-public-search-form='true']");
  if (!form) {
    return;
  }
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var input = form.querySelector("input[name='q']");
    var q = input ? input.value.trim() : "";
    window.location.href = q ? ("/search-results?q=" + encodeURIComponent(q)) : "/search-results";
  });
}

function wirePublicPlayerActions() {
  document.addEventListener("click", function (event) {
    var playButton = event.target.closest("[data-play-track-id]");
    if (playButton) {
      event.preventDefault();
      var trackId = String(playButton.getAttribute("data-play-track-id"));
      var queueKey = playButton.getAttribute("data-queue-key") || "";
      var queue = PUBLIC_QUEUES[queueKey] || [];
      var track = queue.find(function (item) { return String(item.id) === trackId; });
      if (track) {
        activateTrack(track, queue, true);
      }
      return;
    }

    var actionButton = event.target.closest("[data-player-action]");
    if (!actionButton) {
      return;
    }
    var action = actionButton.getAttribute("data-player-action");
    ensurePlayer();
    if (!PUBLIC_PLAYER.currentTrack && action !== "favorite") {
      return;
    }
    if (action === "toggle") {
      if (PUBLIC_PLAYER.audio.paused) {
        PUBLIC_PLAYER.audio.play().catch(function () {});
      } else {
        PUBLIC_PLAYER.audio.pause();
      }
    } else if (action === "prev") {
      playRelativeTrack(-1);
    } else if (action === "next") {
      playRelativeTrack(1);
    }
  });

  document.addEventListener("input", function (event) {
    if (event.target && event.target.id === "global-player-progress" && PUBLIC_PLAYER.audio) {
      var duration = isFinite(PUBLIC_PLAYER.audio.duration) ? PUBLIC_PLAYER.audio.duration : 0;
      if (duration > 0) {
        PUBLIC_PLAYER.audio.currentTime = (Number(event.target.value) / 100) * duration;
      }
    }
    if (event.target && event.target.id === "global-player-volume" && PUBLIC_PLAYER.audio) {
      PUBLIC_PLAYER.audio.volume = Number(event.target.value);
      savePlayerState();
    }
  });
}

function renderHomePage() {
  ensurePlayer();
  pubFetch("catalog", {}).then(function (d) {
    if (!d.ok) {
      return;
    }
    var tracks = d.tracks || [];
    var leadTrack = tracks[0] || null;
    renderTrackCards(document.getElementById("home-published-grid"), tracks, "home-published");
    if (leadTrack && !PUBLIC_PLAYER.currentTrack) {
      activateTrack(leadTrack, tracks, false);
    } else {
      updatePlayerChrome();
    }
  });
}

function runPublicPageHydration() {
  var page = pageName();
  var params = new URLSearchParams(window.location.search);
  if (!page) {
    return;
  }

  if (page === "home" || page === "home-discovery-hub-spotify-style") {
    if (!document.getElementById("global-public-player")) {
      document.body.insertAdjacentHTML("beforeend", playerMarkup());
    }
    wireSearchForm();
    renderHomePage();
    return;
  }

  if (page === "search-results") {
    renderShellPage("Search Results", "Live search across tracks and artists.", function (root) {
      var q = params.get("q") || "";
      pubFetch("search", { q: q }).then(function (d) {
        if (!d.ok) return;
        root.innerHTML = "<div class='mb-8'><p class='text-sm text-on-surface-variant'>Results for <span class='text-white font-bold'>" + esc(d.query || q || "all tracks") + "</span></p></div><div id='search-results-grid' class='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6'></div>";
        renderTrackCards(document.getElementById("search-results-grid"), d.results || [], "search");
      });
    });
    wireSearchForm();
    return;
  }

  if (page === "liked-songs-favorites") {
    renderShellPage("Liked Songs", "Your public-facing favorites and high-affinity tracks.", function (root) {
      pubFetch("liked", {}).then(function (d) {
        if (!d.ok) return;
        root.innerHTML = "<div class='mb-8 text-sm text-on-surface-variant'>Source: " + esc(d.source) + "</div><div id='liked-track-list'></div>";
        renderTrackRows(document.getElementById("liked-track-list"), d.tracks || [], "liked");
      });
    });
    wireSearchForm();
    return;
  }

  if (page === "genres-directory") {
    renderShellPage("Genres", "Browse the catalog by style and movement.", function (root) {
      pubFetch("genres", {}).then(function (d) {
        if (!d.ok) return;
        renderGenresGrid(root, d.genres || []);
      });
    });
    wireSearchForm();
    return;
  }

  if (page === "genre-detail") {
    renderShellPage("Genre Detail", "Tracks currently published under this genre.", function (root) {
      pubFetch("genre", { slug: params.get("slug") || "" }).then(function (d) {
        if (!d.ok) {
          root.innerHTML = "<p class='text-sm text-on-surface-variant'>Genre not found.</p>";
          return;
        }
        root.innerHTML = "<div class='mb-8'><h1 class='text-5xl font-black font-headline tracking-tighter'>" + esc(d.genre.name) + "</h1><p class='mt-3 text-on-surface-variant'>" + esc(d.genre.description || "Live genre feed from the database.") + "</p></div><div id='genre-track-grid' class='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6'></div>";
        renderTrackCards(document.getElementById("genre-track-grid"), d.tracks || [], "genre");
      });
    });
    wireSearchForm();
    return;
  }

  if (page === "public-artist-profile") {
    renderShellPage("Artist Profile", "Live artist data and published tracks.", function (root) {
      var artistId = params.get("artist_id") || "";
      if (!artistId) {
        root.innerHTML = "<p class='text-sm text-on-surface-variant'>Choose an artist from Home or Search to view their profile.</p>";
        return;
      }
      pubFetch("artist", { artist_id: artistId }).then(function (d) {
        if (!d.ok) {
          root.innerHTML = "<p class='text-sm text-on-surface-variant'>Artist not found.</p>";
          return;
        }
        renderArtistHero(root, d.artist, d.tracks || []);
      });
    });
    wireSearchForm();
    return;
  }

  if (page === "track-detail-now-playing") {
    renderShellPage("Track Detail", "Detailed metadata and playback actions.", function (root) {
      var trackId = params.get("track_id") || "";
      if (!trackId) {
        root.innerHTML = "<p class='text-sm text-on-surface-variant'>Choose a track from Home, Trending, or Search to open playback details.</p>";
        return;
      }
      pubFetch("track", { track_id: trackId }).then(function (d) {
        if (!d.ok) {
          root.innerHTML = "<p class='text-sm text-on-surface-variant'>Track not found.</p>";
          return;
        }
        renderTrackDetail(root, d.track);
      });
    });
    wireSearchForm();
    return;
  }

  if (page === "public-stream") {
    renderShellPage("Public Stream", "Real playback with the shared music bar.", function (root) {
      var streamTrackId = params.get("track_id") || "";
      if (!streamTrackId) {
        root.innerHTML = "<p class='text-sm text-on-surface-variant'>Choose a track to start the public stream.</p>";
        return;
      }
      pubFetch("track", { track_id: streamTrackId }).then(function (d) {
        if (!d.ok || !d.track) {
          root.innerHTML = "<p class='text-sm text-on-surface-variant'>Track not found.</p>";
          return;
        }
        activateTrack(d.track, [d.track], true);
        renderTrackDetail(root, d.track);
      });
    });
    wireSearchForm();
    return;
  }

  if (page === "new-releases") {
    renderShellPage("New Releases", "The freshest published tracks in the catalog.", function (root) {
      pubFetch("new_releases", {}).then(function (d) {
        if (!d.ok) return;
        root.innerHTML = "<div id='new-release-grid' class='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6'></div>";
        renderTrackCards(document.getElementById("new-release-grid"), d.tracks || [], "new-releases");
      });
    });
    wireSearchForm();
    return;
  }

  if (page === "popular-tracks") {
    renderShellPage("Popular Tracks", "The most downloaded and replayed records right now.", function (root) {
      pubFetch("popular", {}).then(function (d) {
        if (!d.ok) return;
        root.innerHTML = "<div id='popular-grid' class='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6'></div>";
        renderTrackCards(document.getElementById("popular-grid"), d.tracks || [], "popular");
      });
    });
    wireSearchForm();
    return;
  }

  if (page === "trending-tracks") {
    renderShellPage("Trending Tracks", "What listeners are streaming now.", function (root) {
      pubFetch("trending", {}).then(function (d) {
        if (!d.ok) return;
        root.innerHTML = "<div id='trending-grid' class='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6'></div>";
        renderTrackCards(document.getElementById("trending-grid"), d.tracks || [], "trending");
      });
    });
    wireSearchForm();
    return;
  }

  if (page === "about-mission") {
    renderShellPage("About & Mission", "Why Local Bongo exists.", renderAboutPage);
    wireSearchForm();
  }
}

document.addEventListener("DOMContentLoaded", function () {
  wirePublicPlayerActions();
  runPublicPageHydration();
});
