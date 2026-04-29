"use strict";

(function () {
  function normalize(value) {
    return String(value || "").replace(/\s+/g, " ").trim().toLowerCase();
  }

  var ICON_PATHS = {
    home: "<path d='M3.5 11.5 12 4l8.5 7.5'/><path d='M5.5 10.5V20h13v-9.5'/><path d='M9.5 20v-5h5v5'/>",
    search: "<path d='M10.8 18.1a7.3 7.3 0 1 1 0-14.6 7.3 7.3 0 0 1 0 14.6Z'/><path d='m16.2 16.2 4.3 4.3'/>",
    library: "<path d='M5 5.5h11.5A2.5 2.5 0 0 1 19 8v11.5H7.5A2.5 2.5 0 0 1 5 17V5.5Z'/><path d='M8.5 8.5h7'/><path d='M8.5 12h7'/><path d='M8.5 15.5H13'/>",
    genre: "<path d='M4.5 5.5h6v6h-6z'/><path d='M13.5 5.5h6v6h-6z'/><path d='M4.5 14.5h6v6h-6z'/><path d='M13.5 14.5h6v6h-6z'/>",
    trending: "<path d='M4 16.5 9 11l4 4 7-8'/><path d='M15 7h5v5'/>",
    release: "<path d='M12 3.5v11'/><path d='m8 10.5 4 4 4-4'/><path d='M5 19.5h14'/>",
    popular: "<path d='M12 3.5 14.6 9l5.9.8-4.2 4.1 1 5.8L12 17l-5.3 2.7 1-5.8-4.2-4.1L9.4 9 12 3.5Z'/>",
    stream: "<path d='M5.5 9.5a7 7 0 0 1 13 0'/><path d='M8.5 12a4 4 0 0 1 7 0'/><path d='M12 14.5v5'/><path d='M9.5 19.5h5'/>",
    dashboard: "<path d='M4.5 5.5h6v7h-6z'/><path d='M13.5 5.5h6v4h-6z'/><path d='M13.5 12.5h6v6h-6z'/><path d='M4.5 15.5h6v3h-6z'/>",
    users: "<path d='M9.5 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z'/><path d='M3.5 20c.7-3.8 3-5.8 6-5.8s5.3 2 6 5.8'/><path d='M16 11.5a3 3 0 0 0 0-6'/><path d='M17 14.5c2 .7 3.2 2.5 3.5 5.5'/>",
    artists: "<path d='M8.5 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z'/><path d='M3.5 21c.7-3.2 2.6-4.8 5-4.8s4.3 1.6 5 4.8'/><path d='M15 4.5v8'/><path d='M15 4.5h5v3h-5'/>",
    tracks: "<path d='M9 18.5a2.5 2.5 0 1 1-2.5-2.5H9v2.5Z'/><path d='M9 16V5.5l9-2v10.5'/><path d='M18 15.5a2.5 2.5 0 1 1-2.5-2.5H18v2.5Z'/>",
    review: "<path d='M5.5 4.5h13v15h-13z'/><path d='M8.5 8h7'/><path d='M8.5 11.5h7'/><path d='M8.5 15h4'/><path d='m15 16 1.2 1.2 2.3-2.7'/>",
    upload: "<path d='M12 15.5v-11'/><path d='m8 8.5 4-4 4 4'/><path d='M5 14.5V19h14v-4.5'/>",
    profile: "<path d='M12 11.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z'/><path d='M5 20.5c.8-4 3.4-6 7-6s6.2 2 7 6'/>",
    insights: "<path d='M5 19.5V5'/><path d='M5 19.5h14'/><path d='M8.5 16v-4'/><path d='M12 16V8'/><path d='M15.5 16v-6'/>",
    settings: "<path d='M12 14.8a2.8 2.8 0 1 0 0-5.6 2.8 2.8 0 0 0 0 5.6Z'/><path d='M19.5 13.2v-2.4l-2.1-.5a6.8 6.8 0 0 0-.8-1.8l1.1-1.8-1.7-1.7-1.8 1.1a6.8 6.8 0 0 0-1.8-.8L12 3.5h-2.4l-.5 2.1a6.8 6.8 0 0 0-1.8.8L5.5 5.3 3.8 7l1.1 1.8a6.8 6.8 0 0 0-.8 1.8L2 11v2.4l2.1.5c.2.6.5 1.2.8 1.8l-1.1 1.8 1.7 1.7 1.8-1.1c.6.3 1.2.6 1.8.8l.5 2.1H12l.5-2.1c.6-.2 1.2-.5 1.8-.8l1.8 1.1 1.7-1.7-1.1-1.8c.3-.6.6-1.2.8-1.8l2-.7Z'/>",
    admin: "<path d='M12 3.5 19 6v5.2c0 4.1-2.7 7.8-7 9.3-4.3-1.5-7-5.2-7-9.3V6l7-2.5Z'/><path d='m9.5 12 1.8 1.8 3.7-4'/>",
    logout: "<path d='M10.5 5H5v14h5.5'/><path d='M14 8.5 17.5 12 14 15.5'/><path d='M17.5 12h-9'/>"
  };

  function hugeIcon(name, active) {
    var paths = ICON_PATHS[name] || ICON_PATHS.dashboard;
    return "<svg class='hgi hgi-stroke hgi-" + name + (active ? " text-primary" : "") + "' width='20' height='20' viewBox='0 0 24 24' fill='none' aria-hidden='true' stroke='currentColor' stroke-width='1.7' stroke-linecap='round' stroke-linejoin='round'>" + paths + "</svg>";
  }

  function currentPathname() {
    return window.location.pathname.replace(/\/$/, "") || "/";
  }

  function navLink(item, current) {
    var active = current === item.href;
    return ""
      + "<a href='" + item.href + "' class='unified-sidebar-link flex items-center gap-4 rounded-xl px-4 py-3 text-sm transition-colors "
      + (active ? "unified-active bg-white/8 text-white border border-white/5" : "text-[#adaaaa] hover:bg-[#1a1a1a] hover:text-white")
      + "'" + (active ? " aria-current='page'" : "") + ">"
      + hugeIcon(item.icon, active)
      + "<span class='font-headline font-bold tracking-tight'>" + item.label + "</span>"
      + "</a>";
  }

  function navMarkup(items) {
    var current = currentPathname();
    return items.map(function (item) {
      return navLink(item, current);
    }).join("");
  }

  function baseAsideClass() {
    return "unified-sidebar fixed left-0 top-0 z-40 hidden h-screen w-64 flex-col gap-2 border-r border-white/5 bg-[#0e0e0e] p-4 md:flex";
  }

  function unifySidebarLinks() {
    var section = normalize(document.body && document.body.getAttribute("data-section"));
    if (section === "artist") {
      buildArtistShell();
      return;
    }

    var aside = document.querySelector("aside");
    if (!aside) {
      return;
    }

    if (section === "admin") {
      renderAdminSidebar(aside);
      return;
    }

    if (section === "discovery") {
      renderPublicSidebar(aside);
    }
  }

  function artistProfileRequest() {
    return fetch("/artist/data?action=summary", { credentials: "same-origin", headers: { "Accept": "application/json" } })
      .then(function (res) { return res.json(); })
      .catch(function () { return null; });
  }

  function artistNavItems(role) {
    var items = [
      { href: "/artist-dashboard", label: "Dashboard", icon: "dashboard" },
      { href: "/my-tracks-manage", label: "My Tracks", icon: "tracks" },
      { href: "/upload-track", label: "Upload Track", icon: "upload" },
      { href: "/track-insights", label: "Insights", icon: "insights" },
      { href: "/edit-artist-profile", label: "Profile", icon: "profile" },
      { href: "/account-settings", label: "Settings", icon: "settings" }
    ];

    if (role === "admin") {
      items.push({ href: "/admin-dashboard", label: "Admin", icon: "admin" });
    }

    return items;
  }

  function adminNavItems() {
    return [
      { href: "/admin-dashboard", label: "Dashboard", icon: "dashboard" },
      { href: "/admin-users-management", label: "Users", icon: "users" },
      { href: "/admin-artists-management", label: "Artists", icon: "artists" },
      { href: "/admin-tracks-catalog", label: "Tracks", icon: "tracks" },
      { href: "/admin-genres-management", label: "Genres", icon: "genre" },
      { href: "/admin-track-review", label: "Review", icon: "review" }
    ];
  }

  function publicNavItems() {
    return [
      { href: "/", label: "Home", icon: "home" },
      { href: "/search-results", label: "Search", icon: "search" },
      { href: "/liked-songs-favorites", label: "Library", icon: "library" },
      { href: "/genres-directory", label: "Genres", icon: "genre" },
      { href: "/trending-tracks", label: "Trending", icon: "trending" },
      { href: "/new-releases", label: "New Releases", icon: "release" },
      { href: "/popular-tracks", label: "Popular", icon: "popular" },
      { href: "/public-stream", label: "Stream", icon: "stream" }
    ];
  }

  function renderPublicSidebar(aside) {
    aside.className = baseAsideClass();
    aside.innerHTML = ""
      + "<div class='mb-8 px-2'>"
      + "<div class='text-xl font-black tracking-tighter text-white font-headline'>Local Bongo</div>"
      + "<div class='mt-1 text-[10px] uppercase tracking-[0.35em] text-on-surface-variant'>Underground TZ</div>"
      + "</div>"
      + "<nav class='flex flex-col gap-2'>" + navMarkup(publicNavItems()) + "</nav>"
      + "<div class='mt-auto rounded-2xl border border-white/5 bg-surface-container-low p-4'>"
      + "<div class='text-xs font-bold text-primary'>Built for the Underground.</div>"
      + "<div class='mt-1 text-[11px] leading-relaxed text-on-surface-variant'>Low Data. No Video.<br/>Imejengwa kwa ajili ya Msanii.</div>"
      + "</div>";
  }

  function renderAdminSidebar(aside) {
    aside.className = baseAsideClass();
    aside.innerHTML = ""
      + "<div class='mb-8 px-2'>"
      + "<div class='text-xl font-black tracking-tighter text-white font-headline'>Local Bongo</div>"
      + "<div class='mt-1 text-[10px] uppercase tracking-[0.35em] text-on-surface-variant'>Admin console</div>"
      + "</div>"
      + "<nav class='flex flex-col gap-2'>" + navMarkup(adminNavItems()) + "</nav>"
      + "<div class='mt-auto rounded-2xl border border-white/5 bg-surface-container-low p-4'>"
      + "<div class='text-xs font-bold text-primary'>Management tools</div>"
      + "<div class='mt-1 text-[11px] text-on-surface-variant'>Review catalog, artists, and platform access.</div>"
      + "<form action='/auth/logout' method='POST' class='mt-4'><button type='submit' class='inline-flex rounded-full border border-white/10 px-4 py-2 text-[11px] font-bold text-white hover:bg-white/5'>" + hugeIcon("logout", false) + "<span class='ml-2'>Logout</span></button></form>"
      + "</div>";
    if (window.LocalBongoSecurity && window.LocalBongoSecurity.wireCsrfForms) {
      window.LocalBongoSecurity.wireCsrfForms();
    }
  }

  function renderArtistSidebar(aside, profile) {
    var role = normalize(profile && profile.role) || "artist";
    var name = (profile && (profile.stage_name || profile.display_name)) || "Artist";
    var roleLabel = role === "admin" ? "Admin Artist" : "Artist Suite";

    aside.className = baseAsideClass();
    aside.innerHTML = ""
      + "<div class='mb-8 px-2'>"
      + "<div class='text-xl font-black tracking-tighter text-white font-headline'>Local Bongo</div>"
      + "<div class='mt-1 text-[10px] uppercase tracking-[0.35em] text-on-surface-variant'>" + roleLabel + "</div>"
      + "</div>"
      + "<nav class='flex flex-col gap-2'>" + navMarkup(artistNavItems(role)) + "</nav>"
      + "<div class='mt-auto rounded-2xl border border-white/5 bg-surface-container-low p-4'>"
      + "<div class='text-xs font-bold text-primary'>" + name + "</div>"
      + "<div class='mt-1 text-[11px] text-on-surface-variant'>" + roleLabel + "</div>"
      + "<div class='mt-4 flex gap-2'>"
      + "<a href='/upload-track' class='inline-flex rounded-full bg-primary px-4 py-2 text-[11px] font-bold text-on-primary-container'>Upload</a>"
      + "<form action='/auth/logout' method='POST'><button type='submit' class='inline-flex rounded-full border border-white/10 px-4 py-2 text-[11px] font-bold text-white'>Logout</button></form>"
      + "</div>"
      + "</div>";
    if (window.LocalBongoSecurity && window.LocalBongoSecurity.wireCsrfForms) {
      window.LocalBongoSecurity.wireCsrfForms();
    }
  }

  function normalizeArtistContentSpacing(main, headerEl) {
    if (!main) {
      return;
    }
    ["pt-16", "pt-20", "pt-24", "pt-28"].forEach(function (cls) {
      main.classList.remove(cls);
    });
    if (!main.classList.contains("ml-64")) {
      main.classList.add("ml-64");
    }

    var firstContent = null;
    Array.prototype.slice.call(main.children).forEach(function (child) {
      if (!firstContent && child !== headerEl && child.tagName !== "SCRIPT") {
        firstContent = child;
      }
    });
    if (!firstContent) {
      return;
    }

    firstContent.className = (firstContent.className || "")
      .replace(/\bpt-16\b/g, "pt-8")
      .replace(/\bpt-20\b/g, "pt-8")
      .replace(/\bpt-24\b/g, "pt-8")
      .replace(/\bpt-28\b/g, "pt-8");

    if (!/\bpt-/.test(firstContent.className || "")) {
      firstContent.style.paddingTop = "2rem";
    }
  }

  function renderArtistHeader(main, profile) {
    if (!main) {
      return;
    }
    var existing = main.querySelector(".artist-shell-header");
    if (existing) {
      return existing;
    }

    var fixedHeaders = document.querySelectorAll("body > header.fixed, body > nav.fixed, main > header.fixed, main > nav.fixed");
    fixedHeaders.forEach(function (node) {
      if (node.closest && node.closest("aside") === null && node !== main) {
        if (node.parentElement === main || node.parentElement === document.body) {
          node.remove();
        }
      }
    });

    var title = document.body && document.body.getAttribute("data-title") || "Artist";
    var name = (profile && (profile.stage_name || profile.display_name)) || "Artist";
    var header = document.createElement("header");
    header.className = "artist-shell-header sticky top-0 z-30 border-b border-white/5 bg-[#0e0e0e]/92 backdrop-blur-xl";
    header.innerHTML = ""
      + "<div class='flex flex-col gap-4 px-8 py-5 md:flex-row md:items-center md:justify-between'>"
      + "<div>"
      + "<p class='text-[10px] font-bold uppercase tracking-[0.35em] text-primary'>Artist Suite</p>"
      + "<h1 class='mt-2 text-3xl font-headline font-black tracking-tighter text-white'>" + title + "</h1>"
      + "<p class='mt-1 text-sm text-on-surface-variant'>Signed in as " + name + "</p>"
      + "</div>"
      + "<div class='flex flex-wrap gap-3'>"
      + "<a href='/artist-dashboard' class='rounded-full border border-white/10 px-5 py-2.5 text-xs font-bold uppercase tracking-[0.18em] text-white hover:bg-white/5'>Overview</a>"
      + "<a href='/upload-track' class='rounded-full bg-primary px-5 py-2.5 text-xs font-bold uppercase tracking-[0.18em] text-on-primary-container hover:brightness-110'>Upload Track</a>"
      + "</div></div>";
    main.insertBefore(header, main.firstChild);
    normalizeArtistContentSpacing(main, header);
    return header;
  }

  function buildArtistShell() {
    var aside = document.querySelector("aside");
    var main = document.querySelector("main");
    if (!aside || !main) {
      return;
    }

    artistProfileRequest().then(function (data) {
      var profile = data && data.profile ? data.profile : {};
      renderArtistSidebar(aside, profile);
      renderArtistHeader(main, profile);
    });
  }

  document.addEventListener("DOMContentLoaded", unifySidebarLinks);
})();
