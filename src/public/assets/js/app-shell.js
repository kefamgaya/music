"use strict";

(function () {
  var routes = [
    { section: "auth", slug: "new-password-reset-form", title: "New Password Reset" },
    { section: "auth", slug: "login-sign-in", title: "Login" },
    { section: "discovery", slug: "home-discovery-hub-spotify-style", title: "Home" },
    { section: "auth", slug: "create-account", title: "Create Account" },
    { section: "discovery", slug: "search-results", title: "Search Results" },
    { section: "auth", slug: "reset-password", title: "Reset Password" },
    { section: "info", slug: "about-mission", title: "About Mission" },
    { section: "info", slug: "404-not-found", title: "404" },
    { section: "artist", slug: "account-settings", title: "Account Settings" },
    { section: "artist", slug: "edit-track", title: "Edit Track" },
    { section: "artist", slug: "my-tracks-manage", title: "My Tracks" },
    { section: "artist", slug: "upload-track", title: "Upload Track" },
    { section: "discovery", slug: "liked-songs-favorites", title: "Liked Songs" },
    { section: "artist", slug: "artist-dashboard", title: "Artist Dashboard" },
    { section: "artist", slug: "edit-artist-profile", title: "Edit Artist" },
    { section: "discovery", slug: "public-artist-profile", title: "Public Artist" },
    { section: "discovery", slug: "track-detail-now-playing", title: "Track Detail" },
    { section: "discovery", slug: "public-stream", title: "Public Stream" },
    { section: "discovery", slug: "genre-detail", title: "Genre Detail" },
    { section: "discovery", slug: "genres-directory", title: "Genres" },
    { section: "discovery", slug: "new-releases", title: "New Releases" },
    { section: "discovery", slug: "popular-tracks", title: "Popular" },
    { section: "discovery", slug: "trending-tracks", title: "Trending" },
    { section: "admin", slug: "admin-dashboard", title: "Admin Dashboard" },
    { section: "admin", slug: "admin-users-management", title: "Admin Users" },
    { section: "admin", slug: "admin-artists-management", title: "Admin Artists" },
    { section: "admin", slug: "admin-track-review", title: "Admin Review" },
    { section: "admin", slug: "admin-tracks-catalog", title: "Admin Catalog" },
    { section: "admin", slug: "admin-genres-management", title: "Admin Genres" },
    { section: "artist", slug: "track-insights", title: "Track Insights" },
    { section: "admin", slug: "admin-login", title: "Admin Login" }
  ];

  function hrefFor(route) {
    if (route.slug === "home-discovery-hub-spotify-style") {
      return "/";
    }
    return "/" + route.slug;
  }

  function createLink(label, href, className) {
    var a = document.createElement("a");
    a.textContent = label;
    a.href = href;
    a.className = className || "app-shell-link";
    return a;
  }

  document.addEventListener("DOMContentLoaded", function () {
    var body = document.body;
    var slug = body.getAttribute("data-page");
    var section = body.getAttribute("data-section");
    if (!slug) {
      return;
    }

    if (section === "artist") {
      return;
    }

    var currentIndex = routes.findIndex(function (route) {
      return route.slug === slug;
    });
    if (currentIndex === -1) {
      return;
    }

    var current = routes[currentIndex];
    var nav = document.createElement("nav");
    nav.className = "app-shell-nav";

    var left = document.createElement("div");
    left.className = "app-shell-group";
    left.appendChild(createLink("All Screens", "/", "app-shell-link"));
    left.appendChild(createLink("Section", "/index.html#" + current.section, "app-shell-link muted"));

    var center = document.createElement("div");
    center.className = "app-shell-group";
    center.appendChild(createLink(current.title, hrefFor(current), "app-shell-link active"));

    var right = document.createElement("div");
    right.className = "app-shell-group";
    if (currentIndex > 0) {
      right.appendChild(createLink("Prev", hrefFor(routes[currentIndex - 1]), "app-shell-link"));
    }
    if (currentIndex < routes.length - 1) {
      right.appendChild(createLink("Next", hrefFor(routes[currentIndex + 1]), "app-shell-link"));
    }

    nav.appendChild(left);
    nav.appendChild(center);
    nav.appendChild(right);
    body.insertBefore(nav, body.firstChild);
  });
})();
