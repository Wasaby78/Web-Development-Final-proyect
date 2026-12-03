
const tracks = [
  {
    title: "Demo track",
    artist: "SoundMind AI",
    source: "assets/music/demo.mp4"
  }
];

// ==========================================
// PERMANENT MUSIC STORAGE - INDEXEDDB
// ==========================================

function openMusicDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("SoundMindMusicDB", 1);

    request.onupgradeneeded = () => {
      const database = request.result;

      if (!database.objectStoreNames.contains("music")) {
        database.createObjectStore("music", {
          keyPath: "id",
          autoIncrement: true
        });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function saveMusicFile(file) {
  const database = await openMusicDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction("music", "readwrite");
    const store = transaction.objectStore("music");

    const request = store.add({
      title: file.name.replace(/\.[^/.]+$/, ""),
      artist: "Added from your device",
      file: file
    });

    let savedId;

    request.onsuccess = () => {
      savedId = request.result;
    };

    transaction.oncomplete = () => {
      database.close();
      resolve(savedId);
    };

    transaction.onerror = () => {
      database.close();
      reject(transaction.error);
    };

    transaction.onabort = () => {
      database.close();
      reject(transaction.error);
    };
  });
}

async function getSavedMusic() {
  const database = await openMusicDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction("music", "readonly");
    const request = transaction.objectStore("music").getAll();

    let savedFiles = [];

    request.onsuccess = () => {
      savedFiles = request.result;
    };

    transaction.oncomplete = () => {
      database.close();
      resolve(savedFiles);
    };

    transaction.onerror = () => {
      database.close();
      reject(transaction.error);
    };
  });
}

async function removeSavedMusic(id) {
  const database = await openMusicDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction("music", "readwrite");
    const store = transaction.objectStore("music");
    if (id === undefined) store.clear();
    else store.delete(id);
    transaction.oncomplete = () => { database.close(); resolve(); };
    transaction.onabort = () => { database.close(); reject(transaction.error); };
  });
}

// ==========================================
// MUSIC PLAYER
// ==========================================

export function initializePlayer() {
  const audio = document.querySelector("#audio-player");
  const title = document.querySelector("#track-title");
  const artist = document.querySelector("#track-artist");
  const playButton = document.querySelector('[data-action="toggle-play"]');
  const progress = document.querySelector("#progress-range");
  const currentTime = document.querySelector("#current-time");
  const duration = document.querySelector("#duration");
  const volume = document.querySelector("#volume-range");
  const volumeValue = document.querySelector("#volume-value");
  const status = document.querySelector("#player-status");
  const trackList = document.querySelector("#track-list");
  const musicUpload = document.querySelector("#music-upload");
  const uploadStatus = document.querySelector("#upload-status");

  if (
    !audio || !title || !artist || !playButton ||
    !progress || !currentTime || !duration ||
    !volume || !volumeValue || !status ||
    !trackList || !musicUpload || !uploadStatus
  ) {
    console.error("SoundMind AI: A required player element is missing.");
    return null;
  }

  let currentTrack = 0;
  let libraryBusy = false;
  const objectUrls = [];

  audio.volume = Number(volume.value);

  // FORMAT TIME
  function formatTime(seconds) {
    if (!Number.isFinite(seconds)) return "0:00";

    const minutes = Math.floor(seconds / 60);
    const remainder = Math.floor(seconds % 60)
      .toString()
      .padStart(2, "0");

    return `${minutes}:${remainder}`;
  }

  // RENDER PLAYLIST
  function renderPlaylist() {
    const focused = document.activeElement;
    const focusAction = focused?.dataset.action;
    const focusTrack = focused?.dataset.track;
    trackList.replaceChildren();
    document.querySelector(".library-count").textContent = String(tracks.length).padStart(2, "0");

    tracks.forEach((track, index) => {
      const button = document.createElement("button");

      button.type = "button";
      button.className = "track-choice";
      button.dataset.action = "select-track";
      button.dataset.track = String(index);
      button.setAttribute(
        "aria-pressed",
        String(index === currentTrack)
      );

      if (index === currentTrack) {
        button.classList.add("is-selected");
      }

      const number = document.createElement("span");
      number.className = "track-number";
      number.textContent = String(index + 1).padStart(2, "0");

      const copy = document.createElement("span");
      copy.className = "track-choice-copy";

      const trackTitle = document.createElement("strong");
      trackTitle.textContent = track.title;

      const trackArtist = document.createElement("small");
      trackArtist.textContent = track.artist;

      copy.append(trackTitle, trackArtist);

      const symbol = document.createElement("span");
      symbol.className = "track-duration";
      symbol.textContent =
        index === currentTrack && !audio.paused ? "♫" : "♪";

      button.append(number, copy, symbol);
      const row = document.createElement("div");
      row.className = "library-row";
      row.append(button);
      if (track.storageId !== undefined) {
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "library-delete";
        remove.dataset.action = "delete-track";
        remove.dataset.track = String(index);
        remove.textContent = "Remove";
        remove.setAttribute("aria-label", `Remove ${track.title}`);
        row.append(remove);
      }
      trackList.append(row);
    });
    if (focusAction && focusTrack !== undefined) {
      const replacement = [...trackList.querySelectorAll("button")].find(b => b.dataset.action === focusAction && b.dataset.track === focusTrack);
      (replacement || trackList.querySelector("button"))?.focus();
    }
  }

  // LOAD TRACK
  function loadTrack(index) {
    if (tracks.length === 0) {
      status.textContent =
        "Your playlist is empty. Add a music file to begin.";
      return;
    }

    currentTrack = (index + tracks.length) % tracks.length;

    const track = tracks[currentTrack];

    title.textContent = track.title;
    artist.textContent = track.artist;
    audio.pause();
    audio.src = track.source;
    playButton.textContent = "▶";
    playButton.setAttribute("aria-label", "Play music");

    progress.value = "0";
    currentTime.textContent = "0:00";
    duration.textContent = "0:00";

    status.textContent = `Selected: ${track.title}`;

    renderPlaylist();
  }

  // PLAY CURRENT TRACK
  async function playCurrentTrack() {
    if (tracks.length === 0) {
      status.textContent = "Add a music file to your playlist first.";
      return;
    }

    try {
      await audio.play();

      playButton.textContent = "Ⅱ";
      playButton.setAttribute("aria-label", "Pause music");

      status.textContent = `Playing: ${tracks[currentTrack].title}`;

      renderPlaylist();
      return true;
    } catch (error) {
      status.textContent =
        `Playback failed: ${error.name || "Unknown error"}. Check the file format and browser support.`;

      console.error("Playback error:", error);
      return false;
    }
  }

  // TOGGLE PLAYBACK
  async function togglePlayback() {
    if (audio.paused) {
      if (!audio.src) {
        loadTrack(currentTrack);
      }

      await playCurrentTrack();
    } else {
      audio.pause();

      playButton.textContent = "▶";
      playButton.setAttribute("aria-label", "Play music");

      status.textContent = "Music paused.";

      renderPlaylist();
    }
  }

  // CHANGE TRACK
  function changeTrack(direction, shouldPlay = true) {
    if (tracks.length === 0) {
      status.textContent = "Add a music file to your playlist first.";
      return;
    }

    loadTrack(currentTrack + direction);

    if (shouldPlay) {
      playCurrentTrack();
    }
  }

  // RESTORE SAVED MUSIC
  async function restoreSavedMusic() {
    try {
      const savedFiles = await getSavedMusic();

      savedFiles.forEach((saved) => {
        const source = URL.createObjectURL(saved.file);

        objectUrls.push(source);

        tracks.push({
          title: saved.title,
          artist: saved.artist,
          source,
          storageId: saved.id
        });
      });

      renderPlaylist();
      document.dispatchEvent(new Event("librarychange"));

      if (savedFiles.length > 0) {
        uploadStatus.textContent =
          `${savedFiles.length} saved song(s) restored.`;
      }
    } catch (error) {
      console.error("Could not restore music:", error);

      uploadStatus.textContent =
        "Could not restore saved music.";
    }
  }

  const restorePromise = restoreSavedMusic();

  async function deleteMusic(index, clear = false) {
    if (libraryBusy) return;
    libraryBusy = true;
    try {
      await restorePromise;
      const selected = tracks[index];
      if (!clear && selected?.storageId === undefined) return;
      if (!confirm(clear ? "Remove all uploaded music from this browser?" : `Remove ${selected.title}?`)) return;
      const active = tracks[currentTrack];
      await removeSavedMusic(clear ? undefined : selected.storageId);
      const removed = clear ? tracks.splice(1) : tracks.splice(index, 1);
      if (removed.includes(active)) loadTrack(0);
      else currentTrack = tracks.indexOf(active);
      removed.forEach(track => URL.revokeObjectURL(track.source));
      renderPlaylist();
      uploadStatus.textContent = `${removed.length} uploaded track(s) removed.`;
      document.dispatchEvent(new Event("librarychange"));
    } catch (error) {
      uploadStatus.textContent = "Could not remove music from browser storage.";
      console.error(error);
    } finally { libraryBusy = false; }
  }

  // EVENT DELEGATION
  document.addEventListener("click", (event) => {
    const actionButton = event.target.closest("button[data-action]");

    if (!actionButton) return;

    const action = actionButton.dataset.action;

    if (action === "delete-track") deleteMusic(Number(actionButton.dataset.track));
    if (action === "clear-library") deleteMusic(0, true);

    if (action === "toggle-play") {
      togglePlayback();
    }

    if (action === "next") {
      changeTrack(1);
    }

    if (action === "previous") {
      changeTrack(-1);
    }

    if (action === "select-track") {
      const selectedIndex = Number(actionButton.dataset.track);

      if (
        Number.isInteger(selectedIndex) &&
        selectedIndex >= 0 &&
        selectedIndex < tracks.length
      ) {
        loadTrack(selectedIndex);
        playCurrentTrack();
      }
    }
  });

  // UPLOAD AND SAVE MUSIC
  musicUpload.addEventListener("change", async () => {
    if (libraryBusy) { musicUpload.value = ""; return; }
    libraryBusy = true;
    await restorePromise;

    const selectedFiles = Array.from(musicUpload.files || []);

    const validFiles = selectedFiles.filter((file) =>
      file.size > 0 && file.size <= 50 * 1024 * 1024 &&
      /\.(mp3|wav|ogg|oga|m4a|aac|flac|mp4|webm)$/i.test(file.name) &&
      (file.type.startsWith("audio/") || ["video/mp4", "video/webm", ""].includes(file.type))
    );

    if (validFiles.length === 0) {
      uploadStatus.textContent =
        "Choose a supported, nonempty media file up to 50 MB.";

      musicUpload.value = "";
      libraryBusy = false;
      return;
    }

    let addedCount = 0;

    for (const file of validFiles) {
      try {
        const id = await saveMusicFile(file);
        const source = URL.createObjectURL(file);

        objectUrls.push(source);

        tracks.push({
          title: file.name.replace(/\.[^/.]+$/, ""),
          artist: "Added from your device",
          source,
          storageId: id
        });

        addedCount++;
      } catch (error) {
        console.error("Could not save music:", error);
      }
    }

    uploadStatus.textContent =
      `${addedCount} saved; ${selectedFiles.length - validFiles.length} rejected; ${validFiles.length - addedCount} could not be saved (check storage space).`;

    renderPlaylist();

    if (addedCount > 0) {
      loadTrack(tracks.length - addedCount);
    }

    musicUpload.value = "";
    libraryBusy = false;
    document.dispatchEvent(new Event("librarychange"));
  });

  // VOLUME CONTROL
  volume.addEventListener("input", () => {
    audio.volume = Number(volume.value);

    volumeValue.textContent =
      `${Math.round(audio.volume * 100)}%`;
  });

  // PROGRESS CONTROL
  progress.addEventListener("input", () => {
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      audio.currentTime =
        (Number(progress.value) / 100) * audio.duration;
    }
  });

  // AUDIO METADATA
  audio.addEventListener("loadedmetadata", () => {
    duration.textContent = formatTime(audio.duration);

    status.textContent =
      `Ready to play: ${tracks[currentTrack].title}`;
  });

  // AUDIO ERROR
  audio.addEventListener("error", () => {
    const mediaError = audio.error;

    const errorMessages = {
      1: "Loading was aborted.",
      2: "A network or local file loading error occurred.",
      3: "The browser could not decode this media file. Try an MP3 file.",
      4: "This file format or codec is not supported by the browser."
    };

    status.textContent =
      errorMessages[mediaError?.code] ||
      "The media file could not be loaded.";
  });

  // UPDATE TIME
  audio.addEventListener("timeupdate", () => {
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      progress.value = String(
        (audio.currentTime / audio.duration) * 100
      );
    }

    currentTime.textContent = formatTime(audio.currentTime);
  });

  // WHEN TRACK ENDS
  audio.addEventListener("ended", () => {
    if (currentTrack < tracks.length - 1) {
      changeTrack(1);
    } else {
      playButton.textContent = "▶";
      playButton.setAttribute("aria-label", "Play music");

      status.textContent = "Playlist finished.";

      renderPlaylist();
    }
  });

  // INITIAL TRACK
  loadTrack(0);

  // PUBLIC PLAYER METHODS
  return {
    getTracks: () =>
      tracks.map((track, index) => ({
        title: track.title,
        artist: track.artist,
        index
      })),

    playTrack: async (index) => {
      if (
        Number.isInteger(index) &&
        index >= 0 &&
        index < tracks.length
      ) {
        loadTrack(index);
        return await playCurrentTrack();
      }
      return false;
    },

    play: () => audio.paused ? playCurrentTrack() : Promise.resolve(true),

    pause: () => {
      audio.pause();

      playButton.textContent = "▶";
      playButton.setAttribute("aria-label", "Play music");

      status.textContent = "Music paused.";

      renderPlaylist();
    },

    next: () => changeTrack(1),

    previous: () => changeTrack(-1),

    changeVolume: (amount) => {
      const nextVolume = Math.min(
        1,
        Math.max(0, audio.volume + amount)
      );

      audio.volume = nextVolume;
      volume.value = String(nextVolume);

      volumeValue.textContent =
        `${Math.round(nextVolume * 100)}%`;
    },

    getAudioElement: () => audio
  };
}
