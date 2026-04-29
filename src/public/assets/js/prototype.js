"use strict";

var PROTOTYPE_ROUTES = {
  authLogin: "/login-sign-in",
  authCreate: "/create-account",
  authReset: "/reset-password",
  home: "/",
  search: "/search-results",
  liked: "/liked-songs-favorites",
  publicArtist: "/public-artist-profile",
  publicStream: "/public-stream",
  nowPlaying: "/track-detail-now-playing",
  genres: "/genres-directory",
  genreDetail: "/genre-detail",
  newReleases: "/new-releases",
  popular: "/popular-tracks",
  trending: "/trending-tracks",
  about: "/about-mission",
  account: "/account-settings",
  editTrack: "/edit-track",
  myTracks: "/my-tracks-manage",
  uploadTrack: "/upload-track",
  artistDashboard: "/artist-dashboard",
  editArtist: "/edit-artist-profile",
  insights: "/track-insights",
  adminLogin: "/admin-login",
  adminDashboard: "/admin-dashboard",
  adminUsers: "/admin-users-management",
  adminArtists: "/admin-artists-management",
  adminReview: "/admin-track-review",
  adminCatalog: "/admin-tracks-catalog",
  adminGenres: "/admin-genres-management"
};

function normalizeText(value) {
  return (value || "").replace(/\s+/g, " ").trim().toLowerCase();
}

function currentPage() {
  return document.body && document.body.getAttribute("data-page");
}

function isAdminContext() {
  var page = currentPage() || "";
  return page.indexOf("admin-") === 0;
}

function resolveRouteFromIntent(text, iconName) {
  var page = currentPage() || "";
  var t = normalizeText(text);
  var icon = normalizeText(iconName);

  if (!t && !icon) {
    return null;
  }

  if (t.indexOf("admin") !== -1 && t.indexOf("login") !== -1) return PROTOTYPE_ROUTES.adminLogin;
  if (t.indexOf("admin dashboard") !== -1) return PROTOTYPE_ROUTES.adminDashboard;
  if (t.indexOf("users") !== -1 && t.indexOf("admin") !== -1) return PROTOTYPE_ROUTES.adminUsers;
  if (t.indexOf("artists") !== -1 && t.indexOf("admin") !== -1) return PROTOTYPE_ROUTES.adminArtists;
  if (t.indexOf("track review") !== -1) return PROTOTYPE_ROUTES.adminReview;
  if (t.indexOf("tracks catalog") !== -1) return PROTOTYPE_ROUTES.adminCatalog;
  if (t.indexOf("genres management") !== -1) return PROTOTYPE_ROUTES.adminGenres;

  if (t.indexOf("forgot") !== -1 || t.indexOf("reset password") !== -1) return PROTOTYPE_ROUTES.authReset;
  if (t.indexOf("create account") !== -1 || t.indexOf("sign up") !== -1 || t.indexOf("register") !== -1) return PROTOTYPE_ROUTES.authCreate;
  if (t.indexOf("back to login") !== -1 || t === "login" || t === "sign in" || t.indexOf("log in") !== -1) {
    return isAdminContext() ? PROTOTYPE_ROUTES.adminLogin : PROTOTYPE_ROUTES.authLogin;
  }

  if (t.indexOf("about") !== -1 || t.indexOf("mission") !== -1) return PROTOTYPE_ROUTES.about;
  if (t.indexOf("home") !== -1 || t.indexOf("discover") !== -1 || icon === "home") return PROTOTYPE_ROUTES.home;
  if (t.indexOf("search") !== -1 || icon === "search") return PROTOTYPE_ROUTES.search;
  if (t.indexOf("library") !== -1 || t.indexOf("liked") !== -1 || t.indexOf("favorites") !== -1 || icon === "favorite") return PROTOTYPE_ROUTES.liked;
  if (t.indexOf("public stream") !== -1 || t.indexOf("stream") !== -1) return PROTOTYPE_ROUTES.publicStream;
  if (t.indexOf("now playing") !== -1 || t.indexOf("track detail") !== -1 || t.indexOf("play") !== -1) return PROTOTYPE_ROUTES.nowPlaying;
  if (t.indexOf("genres") !== -1) return PROTOTYPE_ROUTES.genres;
  if (t.indexOf("genre detail") !== -1) return PROTOTYPE_ROUTES.genreDetail;
  if (t.indexOf("new releases") !== -1) return PROTOTYPE_ROUTES.newReleases;
  if (t.indexOf("popular") !== -1) return PROTOTYPE_ROUTES.popular;
  if (t.indexOf("trending") !== -1) return PROTOTYPE_ROUTES.trending;

  if (t.indexOf("account settings") !== -1 || (t === "settings" && !isAdminContext()) || icon === "settings") return PROTOTYPE_ROUTES.account;
  if (t.indexOf("upload") !== -1) return PROTOTYPE_ROUTES.uploadTrack;
  if (t.indexOf("my tracks") !== -1) return PROTOTYPE_ROUTES.myTracks;
  if (t.indexOf("edit track") !== -1) return PROTOTYPE_ROUTES.editTrack;
  if (t.indexOf("edit artist") !== -1) return PROTOTYPE_ROUTES.editArtist;
  if (t.indexOf("public artist") !== -1 || t.indexOf("artist profile") !== -1) return PROTOTYPE_ROUTES.publicArtist;
  if (t.indexOf("insights") !== -1) return PROTOTYPE_ROUTES.insights;
  if (t.indexOf("dashboard") !== -1) return isAdminContext() ? PROTOTYPE_ROUTES.adminDashboard : PROTOTYPE_ROUTES.artistDashboard;

  if (icon === "library_music") return PROTOTYPE_ROUTES.liked;

  if (page === "404-not-found") return PROTOTYPE_ROUTES.home;
  return null;
}

function wireOtpInputs() {
  var otpRows = document.querySelectorAll("div > input[maxlength='1']");
  otpRows.forEach(function (input) {
    input.addEventListener("input", function () {
      input.value = input.value.replace(/\s+/g, "").slice(0, 1);
      if (!input.value) {
        return;
      }
      var next = input.nextElementSibling;
      if (next && next.tagName === "INPUT") {
        next.focus();
      }
    });

    input.addEventListener("keydown", function (event) {
      if (event.key === "Backspace" && !input.value) {
        var prev = input.previousElementSibling;
        if (prev && prev.tagName === "INPUT") {
          prev.focus();
        }
      }
    });
  });
}

function wirePasswordVisibility() {
  var toggles = document.querySelectorAll(".material-symbols-outlined");
  toggles.forEach(function (icon) {
    var text = icon.textContent.trim();
    if (text !== "visibility" && text !== "visibility_off") {
      return;
    }
    var field = icon.parentElement && icon.parentElement.querySelector("input[type='password']");
    if (!field) {
      return;
    }
    icon.style.cursor = "pointer";
    icon.addEventListener("click", function () {
      var isHidden = field.type === "password";
      field.type = isHidden ? "text" : "password";
      icon.textContent = isHidden ? "visibility_off" : "visibility";
    });
  });
}

function wirePlaceholderLinks() {
  var links = document.querySelectorAll("a[href='#']");
  links.forEach(function (link) {
    var icon = link.querySelector(".material-symbols-outlined");
    var destination = resolveRouteFromIntent(link.textContent, icon && icon.textContent);
    if (destination) {
      link.setAttribute("href", destination);
      return;
    }
    link.addEventListener("click", function (event) {
      event.preventDefault();
    });
  });
}

function wireLogoutLinks() {
  document.querySelectorAll("a[href='/auth/logout']").forEach(function (link) {
    link.addEventListener("click", function (event) {
      event.preventDefault();
      getLocalBongoCsrfToken().then(function (token) {
        var form = document.createElement("form");
        form.method = "POST";
        form.action = "/auth/logout";
        var input = document.createElement("input");
        input.type = "hidden";
        input.name = "csrf_token";
        input.value = token;
        form.appendChild(input);
        document.body.appendChild(form);
        form.submit();
      });
    });
  });
}

function wireFormNavigation() {
  var page = currentPage();
  var submitRouteByPage = {
    "login-sign-in": PROTOTYPE_ROUTES.home,
    "create-account": PROTOTYPE_ROUTES.artistDashboard,
    "new-password-reset-form": PROTOTYPE_ROUTES.authLogin,
    "reset-password": PROTOTYPE_ROUTES.authLogin,
    "upload-track": PROTOTYPE_ROUTES.myTracks,
    "edit-track": PROTOTYPE_ROUTES.myTracks,
    "edit-artist-profile": PROTOTYPE_ROUTES.artistDashboard,
    "account-settings": PROTOTYPE_ROUTES.artistDashboard,
    "admin-login": PROTOTYPE_ROUTES.adminDashboard,
    "admin-users-management": PROTOTYPE_ROUTES.adminUsers,
    "admin-artists-management": PROTOTYPE_ROUTES.adminArtists,
    "admin-track-review": PROTOTYPE_ROUTES.adminReview,
    "admin-tracks-catalog": PROTOTYPE_ROUTES.adminCatalog,
    "admin-genres-management": PROTOTYPE_ROUTES.adminGenres
  };

  var destination = submitRouteByPage[page];
  if (!destination) {
    return;
  }

  var forms = document.querySelectorAll("form");
  forms.forEach(function (form) {
    var action = (form.getAttribute("action") || "").trim();
    var isRealSubmit = action && action !== "#" && !form.hasAttribute("data-prototype-flow");
    if (isRealSubmit) {
      return;
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      window.location.href = destination;
    });
  });
}

function getLocalBongoCsrfToken() {
  if (window.LocalBongoSecurity && window.LocalBongoSecurity.csrfToken) {
    return Promise.resolve(window.LocalBongoSecurity.csrfToken);
  }

  return fetch("/auth/csrf", { credentials: "same-origin", headers: { "Accept": "application/json" } })
    .then(function (res) {
      if (!res.ok) {
        throw new Error("Could not load security token.");
      }
      return res.json();
    })
    .then(function (data) {
      if (!data || !data.ok || !data.token) {
        throw new Error("Security token is unavailable.");
      }
      window.LocalBongoSecurity = window.LocalBongoSecurity || {};
      window.LocalBongoSecurity.csrfToken = data.token;
      return data.token;
    });
}

function applyCsrfTokenToForms(token) {
  document.querySelectorAll("form[method='POST'], form[method='post']").forEach(function (form) {
    var input = form.querySelector("input[name='csrf_token']");
    if (!input) {
      input = document.createElement("input");
      input.type = "hidden";
      input.name = "csrf_token";
      form.appendChild(input);
    }
    input.value = token;
  });
}

function wireCsrfForms() {
  getLocalBongoCsrfToken()
    .then(applyCsrfTokenToForms)
    .catch(function () {
      // The server will reject unsafe POSTs if the token cannot be loaded.
    });
}

window.LocalBongoSecurity = window.LocalBongoSecurity || {};
window.LocalBongoSecurity.getCsrfToken = getLocalBongoCsrfToken;
window.LocalBongoSecurity.wireCsrfForms = wireCsrfForms;

function wireStatusBanner() {
  var params = new URLSearchParams(window.location.search);
  var status = params.get("status");
  var message = params.get("message");

  if (!status || !message) {
    return;
  }

  var banner = document.createElement("div");
  banner.style.position = "fixed";
  banner.style.top = "66px";
  banner.style.left = "50%";
  banner.style.transform = "translateX(-50%)";
  banner.style.zIndex = "1200";
  banner.style.maxWidth = "min(92vw, 640px)";
  banner.style.padding = "10px 14px";
  banner.style.borderRadius = "10px";
  banner.style.fontSize = "13px";
  banner.style.fontWeight = "600";
  banner.style.border = status === "success" ? "1px solid #1f7d3c" : "1px solid #8e3428";
  banner.style.background = status === "success" ? "rgba(14, 60, 30, 0.95)" : "rgba(85, 20, 20, 0.95)";
  banner.style.color = "#fff";
  banner.textContent = message;
  document.body.appendChild(banner);

  setTimeout(function () {
    banner.remove();
  }, 4500);
}

function wireOtpPrefillFromQuery() {
  if (currentPage() !== "new-password-reset-form") {
    return;
  }

  fetch("/auth/reset-code", { credentials: "same-origin", headers: { "Accept": "application/json" } })
    .then(function (res) {
      if (!res.ok) {
        return null;
      }
      return res.json();
    })
    .then(function (data) {
      var otp = data && data.ok ? String(data.code || "") : "";
      if (!otp || otp.length < 6) {
        return;
      }

      var inputs = [
        document.querySelector("input[name='otp_1']"),
        document.querySelector("input[name='otp_2']"),
        document.querySelector("input[name='otp_3']"),
        document.querySelector("input[name='otp_4']"),
        document.querySelector("input[name='otp_5']"),
        document.querySelector("input[name='otp_6']")
      ];

      for (var i = 0; i < 6; i++) {
        if (inputs[i]) {
          inputs[i].value = otp.charAt(i);
        }
      }
    })
    .catch(function () {});
}

document.addEventListener("DOMContentLoaded", function () {
  wireOtpInputs();
  wirePasswordVisibility();
  wirePlaceholderLinks();
  wireLogoutLinks();
  wireFormNavigation();
  wireCsrfForms();
  wireStatusBanner();
  wireOtpPrefillFromQuery();
});
