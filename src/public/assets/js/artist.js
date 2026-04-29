"use strict";

function artistGet(path) {
  return fetch(path, { credentials: "same-origin", headers: { "Accept": "application/json" } }).then(function (res) {
    if (!res.ok) {
      throw new Error("Request failed with status " + res.status);
    }
    return res.json();
  });
}

function numberFmt(value) {
  var n = Number(value || 0);
  return n.toLocaleString();
}

function escHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function updateDashboardSummary() {
  var page = document.body && document.body.getAttribute("data-page");
  if (page !== "artist-dashboard") {
    return;
  }

  artistGet("/artist/data?action=summary")
    .then(function (data) {
      if (!data || !data.ok || !data.summary) {
        return;
      }
      var s = data.summary;
      var tracks = document.querySelector("[data-stat='tracks_uploaded']");
      var streams = document.querySelector("[data-stat='total_streams']");
      var downloads = document.querySelector("[data-stat='total_downloads']");
      var likes = document.querySelector("[data-stat='total_likes']");
      var artistName = document.querySelector("[data-artist-name]");
      var artistRole = document.querySelector("[data-artist-role]");
      var artistGreeting = document.querySelector("[data-artist-greeting]");
      var artistBio = document.querySelector("[data-artist-bio]");
      var activity = document.querySelector("[data-dashboard-activity]");
      if (tracks) tracks.textContent = numberFmt(s.tracks_uploaded);
      if (streams) streams.textContent = numberFmt(s.total_streams);
      if (downloads) downloads.textContent = numberFmt(s.total_downloads);
      if (likes) likes.textContent = numberFmt(s.total_likes);

      var profile = data.profile || {};
      var displayName = profile.stage_name || profile.display_name || "Artist";
      if (artistName) artistName.textContent = displayName;
      if (artistRole) artistRole.textContent = profile.role === "admin" ? "Admin" : "Artist";
      if (artistGreeting) artistGreeting.textContent = "Hello, " + displayName;
      if (artistBio) {
        artistBio.textContent = profile.bio || profile.genre_summary || "Your catalog is live. Track your releases and publish the next one when ready.";
      }

      if (activity) {
        var recentTracks = Array.isArray(data.recent_tracks) ? data.recent_tracks : [];
        if (!recentTracks.length) {
          activity.innerHTML = "<div class='p-4 bg-surface-container-low rounded-xl text-on-surface-variant'>No activity yet. Upload your first track.</div>";
        } else {
          activity.innerHTML = recentTracks.map(function (track) {
            var createdAt = track.created_at ? new Date(track.created_at.replace(" ", "T")) : null;
            var label = createdAt && !Number.isNaN(createdAt.getTime())
              ? createdAt.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })
              : "Recent release";
          return ""
              + "<div class='flex items-center justify-between p-4 bg-surface-container-low rounded-xl group hover:bg-surface-container transition-all'>"
              + "<div class='flex items-center gap-6'>"
              + "<div class='relative w-16 h-16 shrink-0 overflow-hidden rounded-lg bg-gradient-to-br from-primary/25 to-tertiary/10'>"
              + (track.cover_url ? ("<img class='w-full h-full object-cover' src='" + escHtml(track.cover_url) + "' alt='Track cover' />") : "")
              + "</div>"
              + "<div>"
              + "<h4 class='font-headline font-bold text-lg'>" + escHtml(track.title) + "</h4>"
              + "<p class='text-sm text-on-surface-variant'>" + escHtml(track.genre_name || "Uncategorized") + " • Uploaded " + label + "</p>"
              + "</div>"
              + "</div>"
              + "<div class='flex gap-4 items-center'>"
              + "<span class='text-xs text-on-surface-variant tabular-nums'>" + numberFmt(track.stream_count) + " plays</span>"
              + "<a class='material-symbols-outlined text-on-surface-variant/40 hover:text-primary transition-colors cursor-pointer' href='/track-insights?id=" + track.id + "'>bar_chart_4_bars</a>"
              + "<a class='material-symbols-outlined text-on-surface-variant/40 hover:text-primary transition-colors cursor-pointer' href='/edit-track?id=" + track.id + "'>edit_note</a>"
              + "</div>"
              + "</div>";
          }).join("");
        }
      }
    })
    .catch(function () {});
}

function renderTracksList() {
  var page = document.body && document.body.getAttribute("data-page");
  if (page !== "my-tracks-manage") {
    return;
  }

  var container = document.querySelector("[data-tracks-list]");
  if (!container) {
    return;
  }

  artistGet("/artist/data?action=tracks")
    .then(function (data) {
      if (!data || !data.ok || !Array.isArray(data.tracks)) {
        return;
      }

      if (!data.tracks.length) {
        container.innerHTML = "<div class='px-6 py-6 text-on-surface-variant'>No tracks yet. Upload your first track.</div>";
        return;
      }

      container.innerHTML = data.tracks
        .map(function (track) {
          var statusClass = track.status === "published" ? "bg-secondary-container text-on-secondary-container" : "bg-surface-container-highest text-on-surface-variant";
          var statusDot = track.status === "published" ? "bg-primary" : "bg-on-surface-variant/40";
          return ""
            + "<div class='grid grid-cols-[80px_1fr_150px_120px_120px_60px] gap-4 px-6 py-6 items-center hover:bg-surface-container transition-colors group'>"
            + "<div class='w-14 h-14 rounded-lg bg-surface-container-high overflow-hidden'>"
            + (track.cover_url ? ("<img class='w-full h-full object-cover' src='" + escHtml(track.cover_url) + "' alt='Track cover' />") : "")
            + "</div>"
            + "<div><p class='font-headline font-bold text-white text-lg tracking-tight'>" + escHtml(track.title) + "</p>"
            + "<p class='text-xs text-on-surface-variant font-label'>" + escHtml(track.genre_name || "Uncategorized") + "</p></div>"
            + "<div><span class='inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider " + statusClass + "'>"
            + "<span class='w-1.5 h-1.5 rounded-full " + statusDot + "'></span>" + track.status + "</span></div>"
            + "<div class='text-right font-headline font-bold text-white tabular-nums'>" + numberFmt(track.stream_count) + "</div>"
            + "<div class='text-right font-headline font-bold text-on-surface-variant tabular-nums'>" + numberFmt(track.download_count) + "</div>"
            + "<div class='text-right'><a class='text-on-surface-variant hover:text-white' href='/edit-track?id=" + track.id + "'>Edit</a></div>"
            + "</div>";
        })
        .join("");
    })
    .catch(function () {});
}

function preloadArtistProfile() {
  var page = document.body && document.body.getAttribute("data-page");
  if (page !== "edit-artist-profile" && page !== "account-settings") {
    return;
  }

  artistGet("/artist/data?action=profile")
    .then(function (data) {
      if (!data || !data.ok || !data.profile) {
        return;
      }

      var p = data.profile;
      var displayName = document.querySelector("[name='display_name']");
      var biography = document.querySelector("[name='biography']");
      var genreSummary = document.querySelector("[name='genre_summary']");
      var email = document.querySelector("[name='email']");
      var phone = document.querySelector("[name='phone']");
      var profileImages = document.querySelectorAll("[data-profile-image-preview]");
      var profileImageName = document.querySelector("[data-profile-image-name]");

      if (displayName && p.stage_name) displayName.value = p.stage_name;
      if (biography && p.bio) biography.value = p.bio;
      if (genreSummary && p.genre_summary) genreSummary.value = p.genre_summary;
      if (email && p.email) email.value = p.email;
      if (phone && p.phone) phone.value = p.phone;
      if (profileImages.length && p.profile_image_url) {
        profileImages.forEach(function (img) {
          img.src = p.profile_image_url;
        });
      }
      if (profileImageName && p.profile_image_path) {
        profileImageName.textContent = p.profile_image_path.split("/").pop();
      }
    })
    .catch(function () {});
}

function preloadTrackForEdit() {
  var page = document.body && document.body.getAttribute("data-page");
  if (page !== "edit-track") {
    return;
  }

  var params = new URLSearchParams(window.location.search);
  var id = params.get("id");
  if (!id) {
    return;
  }

  var trackIdField = document.querySelector("[name='track_id']");
  if (trackIdField) {
    trackIdField.value = id;
  }

  artistGet("/artist/data?action=tracks")
    .then(function (data) {
      if (!data || !data.ok || !Array.isArray(data.tracks)) {
        return;
      }
      var found = data.tracks.find(function (t) {
        return String(t.id) === String(id);
      });
      if (!found) {
        return;
      }

      var title = document.querySelector("[name='title']");
      var description = document.querySelector("[name='description']");
      var genre = document.querySelector("[name='genre']");
      if (title) title.value = found.title || "";
      if (description) description.value = found.description || "";
      if (genre && found.genre_name) genre.value = found.genre_name;
    })
    .catch(function () {});
}

function setupUploadTrackPage() {
  var page = document.body && document.body.getAttribute("data-page");
  if (page !== "upload-track") {
    return;
  }

  var artistNameField = document.querySelector("[data-upload-artist-name]");
  var genreSelect = document.querySelector("[data-upload-genre-select]");
  var audioInput = document.getElementById("audio_file");
  var coverInput = document.getElementById("cover_image_file");
  var fileCard = document.querySelector("[data-upload-file-card]");
  var fileName = document.querySelector("[data-upload-file-name]");
  var fileSize = document.querySelector("[data-upload-file-size]");
  var fileType = document.querySelector("[data-upload-file-type]");
  var clearAudio = document.querySelector("[data-upload-clear-audio]");
  var coverCard = document.querySelector("[data-cover-preview-card]");
  var coverImage = document.querySelector("[data-cover-preview-image]");
  var coverName = document.querySelector("[data-cover-preview-name]");
  var clearCover = document.querySelector("[data-upload-clear-cover]");
  var form = document.getElementById("upload-track-form");
  var dialog = document.querySelector("[data-upload-progress-dialog]");
  var dialogMessage = document.querySelector("[data-upload-progress-message]");
  var dialogValue = document.querySelector("[data-upload-progress-value]");
  var dialogBar = document.querySelector("[data-upload-progress-bar]");
  var dialogClose = document.querySelector("[data-upload-progress-close]");
  var submittingIntent = "publish";

  artistGet("/artist/data?action=profile")
    .then(function (data) {
      if (!data || !data.ok || !data.profile) {
        return;
      }
      if (artistNameField) {
        artistNameField.value = data.profile.stage_name || data.profile.display_name || "Artist";
      }
    })
    .catch(function () {});

  artistGet("/artist/data?action=genres")
    .then(function (data) {
      if (!genreSelect || !data || !data.ok || !Array.isArray(data.genres)) {
        return;
      }
      var options = ["<option value=''>Select a genre</option>"];
      data.genres.forEach(function (genre) {
        options.push("<option value='" + genre.name + "'>" + genre.name + "</option>");
      });
      genreSelect.innerHTML = options.join("");
    })
    .catch(function () {
      if (genreSelect) {
        genreSelect.innerHTML = "<option value=''>Enter genre later</option>";
      }
    });

  function resetAudioState() {
    if (audioInput) {
      audioInput.value = "";
    }
    if (fileCard) {
      fileCard.classList.add("hidden");
    }
    if (fileName) {
      fileName.textContent = "No file selected";
    }
    if (fileSize) {
      fileSize.textContent = "0 MB";
    }
    if (fileType) {
      fileType.textContent = "MP3";
    }
  }

  function resetCoverState() {
    if (coverInput) {
      coverInput.value = "";
    }
    if (coverCard) {
      coverCard.classList.add("hidden");
    }
    if (coverImage) {
      coverImage.removeAttribute("src");
    }
    if (coverName) {
      coverName.textContent = "No image selected";
    }
  }

  if (audioInput) {
    audioInput.addEventListener("change", function () {
      var file = audioInput.files && audioInput.files[0];
      if (!file) {
        resetAudioState();
        return;
      }
      if (fileCard) {
        fileCard.classList.remove("hidden");
      }
      if (fileName) {
        fileName.textContent = file.name;
      }
      if (fileSize) {
        fileSize.textContent = (file.size / (1024 * 1024)).toFixed(2) + " MB";
      }
      if (fileType) {
        fileType.textContent = (file.type || "audio/mpeg").replace("audio/", "").toUpperCase();
      }
    });
  }

  if (clearAudio) {
    clearAudio.addEventListener("click", resetAudioState);
  }

  if (coverInput) {
    coverInput.addEventListener("change", function () {
      var file = coverInput.files && coverInput.files[0];
      if (!file) {
        resetCoverState();
        return;
      }
      var url = URL.createObjectURL(file);
      if (coverCard) {
        coverCard.classList.remove("hidden");
      }
      if (coverImage) {
        coverImage.src = url;
      }
      if (coverName) {
        coverName.textContent = file.name;
      }
    });
  }

  if (clearCover) {
    clearCover.addEventListener("click", resetCoverState);
  }

  if (form) {
    form.querySelectorAll("button[name='intent']").forEach(function (button) {
      button.addEventListener("click", function () {
        submittingIntent = button.value || "publish";
      });
    });

    function setDialogState(percent, message, canClose) {
      if (dialogValue) {
        dialogValue.textContent = percent + "%";
      }
      if (dialogBar) {
        dialogBar.style.width = percent + "%";
      }
      if (dialogMessage) {
        dialogMessage.textContent = message;
      }
      if (dialogClose) {
        dialogClose.classList.toggle("hidden", !canClose);
      }
    }

    if (dialogClose && dialog) {
      dialogClose.addEventListener("click", function () {
        dialog.close();
      });
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      var formData = new FormData(form);
      formData.set("intent", submittingIntent);

      var audio = audioInput && audioInput.files && audioInput.files[0];
      if (!audio) {
        window.alert("Choose an MP3 before uploading.");
        return;
      }

      if (dialog && typeof dialog.showModal === "function") {
        setDialogState(0, "Preparing your release files...", false);
        dialog.showModal();
      }

      var xhr = new XMLHttpRequest();
      xhr.open("POST", form.action, true);
      xhr.setRequestHeader("X-Requested-With", "XMLHttpRequest");

      xhr.upload.addEventListener("progress", function (progressEvent) {
        if (!progressEvent.lengthComputable) {
          return;
        }
        var percent = Math.max(1, Math.min(100, Math.round((progressEvent.loaded / progressEvent.total) * 100)));
        setDialogState(percent, percent < 100 ? "Uploading audio and artwork..." : "Finalizing database record...", false);
      });

      xhr.addEventListener("load", function () {
        var response = null;
        try {
          response = JSON.parse(xhr.responseText || "{}");
        } catch (err) {
          response = null;
        }

        if (xhr.status >= 200 && xhr.status < 300 && response && response.ok) {
          setDialogState(100, response.message || "Track uploaded successfully.", false);
          window.location.href = response.redirect || "/my-tracks-manage";
          return;
        }

        setDialogState(0, (response && response.message) || "Upload failed. Check the form and try again.", true);
      });

      xhr.addEventListener("error", function () {
        setDialogState(0, "Upload request failed. Check your connection and try again.", true);
      });

      xhr.send(formData);
    });
  }
}

function setupArtistProfileImagePicker() {
  var page = document.body && document.body.getAttribute("data-page");
  if (page !== "edit-artist-profile") {
    return;
  }

  var input = document.getElementById("avatar-upload");
  var images = document.querySelectorAll("[data-profile-image-preview]");
  var name = document.querySelector("[data-profile-image-name]");
  var removeButton = document.querySelector("[data-profile-image-remove]");
  var removeField = document.querySelector("[name='remove_profile_image']");
  var form = document.getElementById("artist-profile-form");
  var dialog = document.querySelector("[data-profile-upload-dialog]");
  var dialogMessage = document.querySelector("[data-profile-upload-message]");
  var dialogValue = document.querySelector("[data-profile-upload-value]");
  var dialogBar = document.querySelector("[data-profile-upload-bar]");
  var dialogClose = document.querySelector("[data-profile-upload-close]");
  if (!input || !images.length) {
    return;
  }

  function setDialogState(percent, message, canClose) {
    if (dialogValue) dialogValue.textContent = percent + "%";
    if (dialogBar) dialogBar.style.width = percent + "%";
    if (dialogMessage) dialogMessage.textContent = message;
    if (dialogClose) dialogClose.classList.toggle("hidden", !canClose);
  }

  if (dialogClose && dialog) {
    dialogClose.addEventListener("click", function () {
      dialog.close();
    });
  }

  function uploadProfileImage(file) {
    if (!form || !file) {
      return;
    }

    var formData = new FormData(form);
    formData.set("profile_image_file", file);
    formData.set("remove_profile_image", "0");

    if (dialog && typeof dialog.showModal === "function") {
      setDialogState(0, "Preparing image upload...", false);
      dialog.showModal();
    }

    var xhr = new XMLHttpRequest();
    xhr.open("POST", form.action, true);
    xhr.setRequestHeader("X-Requested-With", "XMLHttpRequest");
    xhr.upload.addEventListener("progress", function (event) {
      if (!event.lengthComputable) {
        return;
      }
      var percent = Math.max(1, Math.min(100, Math.round((event.loaded / event.total) * 100)));
      setDialogState(percent, percent < 100 ? "Uploading profile image..." : "Finalizing artist profile...", false);
    });
    xhr.addEventListener("load", function () {
      var response = null;
      try {
        response = JSON.parse(xhr.responseText || "{}");
      } catch (err) {
        response = null;
      }

      if (xhr.status >= 200 && xhr.status < 300 && response && response.ok) {
        setDialogState(100, response.message || "Profile image updated.", false);
        window.setTimeout(function () {
          if (dialog && dialog.open) {
            dialog.close();
          }
        }, 500);
        return;
      }

      setDialogState(0, (response && response.message) || "Profile image upload failed.", true);
    });
    xhr.addEventListener("error", function () {
      setDialogState(0, "Profile image upload request failed.", true);
    });
    xhr.send(formData);
  }

  input.addEventListener("change", function () {
    var file = input.files && input.files[0];
    if (!file) {
      return;
    }
    var url = URL.createObjectURL(file);
    if (removeField) {
      removeField.value = "0";
    }
    images.forEach(function (img) {
      img.src = url;
    });
    if (name) {
      name.textContent = file.name;
    }
    uploadProfileImage(file);
  });

  if (removeButton) {
    removeButton.addEventListener("click", function () {
      input.value = "";
      if (removeField) {
        removeField.value = "1";
      }
      images.forEach(function (img) {
        img.src = "https://lh3.googleusercontent.com/aida-public/AB6AXuB0C-tuYQ8wQZdB917ulIXuCAKgK56Uv7xRlEUcyosTos20TOEjRL-bohc4e4_GVUPKivOrOEsPFMdLvIcr1qcVctmJFXYFCFOn1Hs6NkIKpsRLmsg1qQDTbVtm4MGMntHc1z9hxKQ9M6MerL7SaFKO8KcE2Ok02ak2BsL9zTdMhaGyKP0ZP8Plbig0fxc1mf5AV5IewDt1MfOerSoLbnKsDF3GdhxU5YVv4NflNN3m08DHqK77t6i8z3S4t3WyU2L4opdDw2M1xck";
      });
      if (name) {
        name.textContent = "Image will be removed on save";
      }
    });
  }
}

function wireArtistButtons() {
  var map = [
    { text: "Upload new track", href: "/upload-track" },
    { text: "Manage tracks", href: "/my-tracks-manage" },
    { text: "Edit profile", href: "/edit-artist-profile" },
    { text: "View All", href: "/my-tracks-manage" },
    { text: "Change password", href: "/reset-password" },
    { text: "Log out", href: "/auth/logout", method: "POST" }
  ];

  var buttons = document.querySelectorAll("button");
  buttons.forEach(function (button) {
    var label = (button.textContent || "").trim();
    var hit = map.find(function (item) {
      return label === item.text;
    });
    if (!hit) {
      return;
    }
    button.addEventListener("click", function () {
      if (hit.method === "POST" && window.LocalBongoSecurity && window.LocalBongoSecurity.getCsrfToken) {
        window.LocalBongoSecurity.getCsrfToken().then(function (token) {
          var form = document.createElement("form");
          form.method = "POST";
          form.action = hit.href;
          var input = document.createElement("input");
          input.type = "hidden";
          input.name = "csrf_token";
          input.value = token;
          form.appendChild(input);
          document.body.appendChild(form);
          form.submit();
        });
        return;
      }
      window.location.href = hit.href;
    });
  });
}

document.addEventListener("DOMContentLoaded", function () {
  updateDashboardSummary();
  renderTracksList();
  preloadArtistProfile();
  preloadTrackForEdit();
  setupUploadTrackPage();
  setupArtistProfileImagePicker();
  wireArtistButtons();
});
