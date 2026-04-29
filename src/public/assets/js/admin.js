"use strict";

function af(action) {
  var u = new URL("/admin/data", window.location.origin);
  u.searchParams.set("action", action);
  var params = new URLSearchParams(window.location.search);
  if (action === "tracks") {
    if (params.get("status")) u.searchParams.set("status", params.get("status"));
    if (params.get("artist_id")) u.searchParams.set("artist_id", params.get("artist_id"));
  }
  if (action === "track_detail" && params.get("track_id")) {
    u.searchParams.set("track_id", params.get("track_id"));
  }
  return fetch(u.toString(), { credentials: "same-origin", headers: { "Accept": "application/json" } }).then(function (r) {
    if (!r.ok) {
      throw new Error("Request failed with status " + r.status);
    }
    return r.json();
  });
}

function adminAction(payload) {
  return (window.LocalBongoSecurity && window.LocalBongoSecurity.getCsrfToken
    ? window.LocalBongoSecurity.getCsrfToken()
    : Promise.resolve(""))
    .then(function (token) {
      var body = new URLSearchParams();
      Object.keys(payload || {}).forEach(function (key) {
        body.set(key, payload[key]);
      });
      if (token) {
        body.set("csrf_token", token);
      }
      return fetch("/admin/action", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Accept": "application/json", "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString()
      });
    })
    .then(function (r) {
      if (!r.ok) {
        throw new Error("Admin action failed with status " + r.status);
      }
      return r.json();
    });
}

function statusPill(status) {
  var s = String(status || "").replace(/_/g, " ");
  var tone = status === "published" || status === "active"
    ? "bg-primary/10 text-primary border border-primary/20"
    : status === "pending_review"
      ? "bg-error/10 text-error border border-error/20"
      : "bg-surface-container-highest text-on-surface-variant";
  return "<span class='px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider " + tone + "'>" + e(s || "unknown") + "</span>";
}

function e(v) { return String(v || "").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function n(v) { return Number(v || 0).toLocaleString(); }
function p() { return document.body.getAttribute("data-page") || ""; }

function nav() {
  var m = { Dashboard:"/admin-dashboard", Users:"/admin-users-management", Artists:"/admin-artists-management", Tracks:"/admin-tracks-catalog", Genres:"/admin-genres-management", Moderation:"/admin-track-review", Catalog:"/admin-tracks-catalog", Metadata:"/admin-genres-management", "Upload Track":"/upload-track" };
  document.querySelectorAll("a[href='#'],button").forEach(function (el) { var t=(el.textContent||"").trim(); if(!m[t]) return; if(el.tagName==="A") el.href=m[t]; else el.addEventListener("click",function(){window.location.href=m[t];}); });
}

function dash() {
  if (p() !== "admin-dashboard") return;
  af("dashboard").then(function (d) {
    if (!d.ok) return;
    var s = d.summary || {}, k = document.querySelectorAll("[data-admin-kpi]");
    if (k.length >= 4) { k[0].textContent=n(s.registered_artists); k[1].textContent=n(s.total_tracks); k[2].textContent=n(s.streams); k[3].textContent=n(s.downloads); }
    var b = document.getElementById("admin-recent-uploads-body"); if (!b) return;
    b.innerHTML = (d.recent_uploads||[]).map(function (r) { return "<tr><td class='px-6 py-4 text-sm font-semibold'>"+e(r.title)+"</td><td class='px-6 py-4 text-sm'>"+e(r.stage_name||"Unknown")+"</td><td class='px-6 py-4 text-xs'>"+e(r.created_at)+"</td><td class='px-6 py-4 text-right text-xs uppercase text-primary'>"+e(r.status)+"</td></tr>"; }).join("") || "<tr><td colspan='4' class='px-6 py-4 text-sm text-on-surface-variant'>No rows</td></tr>";
  });
}

function users() {
  if (p() !== "admin-users-management") return;
  af("users").then(function (d) {
    var b = document.getElementById("admin-users-body"); if (!b || !d.ok) return;
    b.innerHTML = (d.users||[]).map(function (u) {
      var active = Number(u.is_active) === 1;
      return "<tr><td class='px-6 py-4 text-xs font-mono'>USR-"+e(u.id)+"</td><td class='px-6 py-4 text-xs'>"+e(u.email||"-")+"<div class='text-[10px] text-on-surface-variant'>"+e(u.phone||"-")+"</div></td><td class='px-6 py-4 text-xs uppercase'>"+e(u.role)+"</td><td class='px-6 py-4 text-xs'>"+statusPill(active ? "active" : "disabled")+"</td><td class='px-6 py-4 text-xs'>"+e(u.created_at)+"</td><td class='px-6 py-4 text-right text-xs'><button class='rounded-full border border-white/10 px-3 py-1 text-[10px] font-bold text-white hover:bg-white/5' data-admin-action='set_user_status' data-user-id='"+e(u.id)+"' data-is-active='"+(active ? "0" : "1")+"'>"+(active ? "Disable" : "Activate")+"</button></td></tr>";
    }).join("") || "<tr><td colspan='6' class='px-6 py-4 text-sm text-on-surface-variant'>No rows</td></tr>";
  });
}

function artists() {
  if (p() !== "admin-artists-management") return;
  af("artists").then(function (d) {
    var b = document.getElementById("admin-artists-body"); if (!b || !d.ok) return;
    b.innerHTML = (d.artists||[]).map(function (a) {
      var active = Number(a.is_active) === 1;
      return "<tr><td class='px-6 py-4'><div class='w-12 h-12 rounded bg-surface-container-highest'></div></td><td class='px-6 py-4 text-xs'><strong>"+e(a.stage_name)+"</strong><div>ID: ART-"+e(a.id)+"</div></td><td class='px-6 py-4 text-xs'>"+e(a.genre_summary||"-")+"</td><td class='px-6 py-4 text-xs'>"+e(a.email||"-")+"<div class='mt-1'>"+statusPill(active ? "active" : "disabled")+"</div></td><td class='px-6 py-4 text-center text-xs'>"+n(a.track_count)+"</td><td class='px-6 py-4 text-xs'>"+e(a.created_at)+"</td><td class='px-6 py-4 text-right text-xs'><div class='flex justify-end gap-2'><a class='rounded-full border border-white/10 px-3 py-1 text-[10px] font-bold text-primary' href='/public-artist-profile?artist_id="+e(a.id)+"'>Open</a><button class='rounded-full border border-white/10 px-3 py-1 text-[10px] font-bold text-white hover:bg-white/5' data-admin-action='set_user_status' data-user-id='"+e(a.user_id)+"' data-is-active='"+(active ? "0" : "1")+"'>"+(active ? "Disable" : "Activate")+"</button><a class='rounded-full border border-white/10 px-3 py-1 text-[10px] font-bold text-white' href='/admin-tracks-catalog?artist_id="+e(a.id)+"'>Tracks</a></div></td></tr>";
    }).join("") || "<tr><td colspan='7' class='px-6 py-4 text-sm text-on-surface-variant'>No rows</td></tr>";
  });
}

function tracks() {
  if (p() !== "admin-tracks-catalog") return;
  af("tracks").then(function (d) {
    var b = document.getElementById("admin-tracks-body"); if (!b || !d.ok) return;
    b.innerHTML = (d.tracks||[]).map(function (t) {
      return "<tr><td class='p-4'><input class='w-4 h-4' type='checkbox'/></td><td class='p-4'><div class='w-10 h-10 rounded bg-surface-container overflow-hidden'>"+(t.cover_url ? "<img class='h-full w-full object-cover' src='"+e(t.cover_url)+"' alt='Track cover'/>" : "")+"</div></td><td class='p-4 text-xs'><strong>"+e(t.title)+"</strong><div>ID: "+e(t.id)+"</div></td><td class='p-4 text-xs'>"+e(t.stage_name||"-")+"</td><td class='p-4 text-xs'>"+e(t.genre_name||"-")+"</td><td class='p-4 text-center text-xs uppercase'>"+statusPill(t.status)+"</td><td class='p-4 text-right text-xs'>"+n(t.stream_count)+"</td><td class='p-4 text-right text-xs'>"+n(t.download_count)+"</td><td class='p-4 text-right text-xs'>"+e(t.created_at)+"</td><td class='p-4 text-right text-xs'><div class='flex justify-end gap-2 flex-wrap'><a class='rounded-full border border-white/10 px-3 py-1 text-[10px] font-bold text-primary' href='/admin-track-review?track_id="+e(t.id)+"'>Review</a><button class='rounded-full border border-white/10 px-3 py-1 text-[10px] font-bold text-white' data-admin-action='set_track_status' data-track-id='"+e(t.id)+"' data-status='published'>Publish</button><button class='rounded-full border border-white/10 px-3 py-1 text-[10px] font-bold text-white' data-admin-action='set_track_status' data-track-id='"+e(t.id)+"' data-status='hidden'>Hide</button><button class='rounded-full border border-error/30 px-3 py-1 text-[10px] font-bold text-error' data-admin-action='delete_track' data-track-id='"+e(t.id)+"'>Delete</button></div></td></tr>";
    }).join("") || "<tr><td colspan='10' class='p-4 text-sm text-on-surface-variant'>No rows</td></tr>";
  });
}

function genres() {
  if (p() !== "admin-genres-management") return;
  af("genres").then(function (d) {
    var b = document.getElementById("admin-genres-body"); if (!b || !d.ok) return;
    b.innerHTML = (d.genres||[]).map(function (g) {
      var active = Number(g.is_active) === 1;
      return "<tr><td class='px-6 py-4'><span class='material-symbols-outlined text-on-surface-variant/30'>drag_indicator</span></td><td class='px-6 py-4 text-sm'><div class='flex items-center gap-3'><span class='h-2 w-2 rounded-full "+(active ? "bg-primary" : "bg-outline-variant")+"'></span><span>"+e(g.name)+"</span></div></td><td class='px-6 py-4 text-xs'>"+n(g.track_count)+" published tracks</td><td class='px-6 py-4 text-right text-xs'><div class='flex justify-end gap-2'><button class='rounded-full border border-white/10 px-3 py-1 text-[10px] font-bold text-white hover:bg-white/5' data-admin-edit-genre='true' data-genre-id='"+e(g.id)+"' data-genre-name='"+e(g.name)+"'>Edit</button><button class='rounded-full border border-white/10 px-3 py-1 text-[10px] font-bold text-white hover:bg-white/5' data-admin-action='set_genre_status' data-genre-id='"+e(g.id)+"' data-is-active='"+(active ? "0" : "1")+"'>"+(active ? "Deactivate" : "Activate")+"</button></div></td></tr>";
    }).join("") || "<tr><td colspan='4' class='px-6 py-4 text-sm text-on-surface-variant'>No rows</td></tr>";
  });
}

function review() {
  if (p() !== "admin-track-review") return;
  var root = document.getElementById("admin-track-review-live"); if (!root) return;
  var params = new URLSearchParams(window.location.search);
  if (params.get("track_id")) {
    af("track_detail").then(function (d) {
      if (!d.ok || !d.track) { root.innerHTML = "<p class='text-sm text-on-surface-variant'>Track not found.</p>"; return; }
      var t = d.track;
      root.innerHTML = "<div class='bg-surface-container p-4 rounded-xl border border-white/10'><p class='text-xs text-on-surface-variant mb-2'>Selected track</p><div class='flex flex-wrap items-center justify-between gap-4'><div><p class='font-bold'>"+e(t.title)+" by "+e(t.stage_name||"Unknown")+"</p><p class='mt-1 text-xs text-on-surface-variant'>"+e(t.genre_name||"Uncategorized")+" • "+e(t.status)+" • "+n(t.stream_count)+" streams</p></div><div class='flex gap-2'><button class='rounded-full bg-primary px-4 py-2 text-xs font-bold text-on-primary-container' data-admin-action='set_track_status' data-track-id='"+e(t.id)+"' data-status='published'>Approve</button><button class='rounded-full border border-white/10 px-4 py-2 text-xs font-bold text-white' data-admin-action='set_track_status' data-track-id='"+e(t.id)+"' data-status='hidden'>Hide</button><button class='rounded-full border border-error/30 px-4 py-2 text-xs font-bold text-error' data-admin-action='set_track_status' data-track-id='"+e(t.id)+"' data-status='rejected'>Reject</button></div></div><audio class='mt-4 w-full' controls src='"+e(t.stream_url || "")+"'></audio></div>";
    });
    return;
  }
  af("tracks").then(function (d) {
    var t = (d.ok ? (d.tracks||[]).find(function (x) { return x.status === "pending_review"; }) : null);
    if (!t) { root.innerHTML = "<p class='text-sm text-on-surface-variant'>No pending tracks.</p>"; return; }
    root.innerHTML = "<div class='bg-surface-container p-4 rounded-xl border border-white/10'><p class='text-xs text-on-surface-variant mb-2'>Live pending track</p><p class='font-bold mb-2'>"+e(t.title)+" by "+e(t.stage_name||"Unknown")+"</p><form action='/admin/review-action' method='POST' class='flex gap-2 flex-wrap'><input type='hidden' name='track_id' value='"+e(t.id)+"'/><input name='review_note' placeholder='Review note' class='bg-surface-container-highest px-3 py-2 rounded text-sm'/><button name='decision' value='approve' class='px-3 py-2 rounded bg-primary text-on-primary-container text-xs font-bold'>Approve</button><button name='decision' value='reject' class='px-3 py-2 rounded bg-error text-on-error text-xs font-bold'>Reject</button></form></div>";
    if (window.LocalBongoSecurity && window.LocalBongoSecurity.wireCsrfForms) {
      window.LocalBongoSecurity.wireCsrfForms();
    }
  });
}

function wireTrackReviewStaticActions() {
  if (p() !== "admin-track-review") return;
  var trackId = new URLSearchParams(window.location.search).get("track_id");
  if (!trackId) return;
  document.querySelectorAll("button").forEach(function (button) {
    var text = (button.textContent || "").trim();
    if (text === "Approve Track") {
      button.setAttribute("data-admin-action", "set_track_status");
      button.setAttribute("data-track-id", trackId);
      button.setAttribute("data-status", "published");
    }
    if (text === "Hide from Feed") {
      button.setAttribute("data-admin-action", "set_track_status");
      button.setAttribute("data-track-id", trackId);
      button.setAttribute("data-status", "hidden");
    }
    if (text === "Delete Permanently") {
      button.setAttribute("data-admin-action", "delete_track");
      button.setAttribute("data-track-id", trackId);
    }
  });
}

function refreshCurrentAdminPage() {
  dash();
  users();
  artists();
  tracks();
  genres();
  review();
}

function wireAdminActions() {
  document.addEventListener("click", function (event) {
    var button = event.target.closest && event.target.closest("[data-admin-action]");
    if (!button) return;
    event.preventDefault();
    var action = button.getAttribute("data-admin-action");
    var payload = { action: action };
    ["userId", "genreId", "trackId", "isActive", "status"].forEach(function (key) {
      var attr = "data-" + key.replace(/[A-Z]/g, function (m) { return "-" + m.toLowerCase(); });
      if (button.hasAttribute(attr)) {
        payload[key.replace(/[A-Z]/g, function (m) { return "_" + m.toLowerCase(); })] = button.getAttribute(attr);
      }
    });
    if (action === "delete_track" && !window.confirm("Delete this track permanently?")) {
      return;
    }
    button.disabled = true;
    adminAction(payload).then(function (result) {
      if (!result.ok) {
        window.alert(result.message || "Admin action failed.");
        return;
      }
      refreshCurrentAdminPage();
    }).catch(function (err) {
      window.alert(err.message || "Admin action failed.");
    }).finally(function () {
      button.disabled = false;
    });
  });

  document.addEventListener("click", function (event) {
    var button = event.target.closest && event.target.closest("[data-admin-edit-genre]");
    if (!button) return;
    event.preventDefault();
    var nextName = window.prompt("Genre name", button.getAttribute("data-genre-name") || "");
    if (!nextName) return;
    adminAction({ action: "update_genre", genre_id: button.getAttribute("data-genre-id"), name: nextName }).then(function (result) {
      if (!result.ok) {
        window.alert(result.message || "Could not update genre.");
        return;
      }
      genres();
    }).catch(function (err) {
      window.alert(err.message || "Could not update genre.");
    });
  });

  document.querySelectorAll("button").forEach(function (button) {
    if ((button.textContent || "").trim() !== "Add Genre") return;
    button.addEventListener("click", function () {
      var name = window.prompt("Genre name");
      if (!name) return;
      adminAction({ action: "create_genre", name: name }).then(function (result) {
        if (!result.ok) {
          window.alert(result.message || "Could not create genre.");
          return;
        }
        genres();
      }).catch(function (err) {
        window.alert(err.message || "Could not create genre.");
      });
    });
  });

  document.querySelectorAll("button").forEach(function (button) {
    if ((button.textContent || "").trim() !== "Create User") return;
    button.addEventListener("click", function () {
      var identity = window.prompt("Email or phone");
      if (!identity) return;
      var role = (window.prompt("Role: artist or admin", "artist") || "artist").toLowerCase();
      var password = window.prompt("Temporary password, at least 8 characters");
      if (!password) return;
      adminAction({ action: "create_user", identity: identity, role: role, password: password }).then(function (result) {
        if (!result.ok) {
          window.alert(result.message || "Could not create user.");
          return;
        }
        users();
        artists();
      }).catch(function (err) {
        window.alert(err.message || "Could not create user.");
      });
    });
  });
}

document.addEventListener("DOMContentLoaded", function () { nav(); wireTrackReviewStaticActions(); wireAdminActions(); refreshCurrentAdminPage(); });
