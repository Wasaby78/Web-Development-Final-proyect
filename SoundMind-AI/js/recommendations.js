
export function initializeRecommendations(player) {
  const form = document.querySelector("#recommendation-form");
  const status = document.querySelector("#recommendation-status");
  const results = document.querySelector("#recommendation-results");
  const moodSelect = document.querySelector("#mood-select");
  const activitySelect = document.querySelector("#activity-select");

  if (!form || !status || !results || !moodSelect || !activitySelect) {
    console.error("SoundMind AI: Recommendation elements not found.");
    return;
  }

  if (
    !player ||
    typeof player.getTracks !== "function" ||
    typeof player.playTrack !== "function"
  ) {
    status.textContent = "Music recommendations are unavailable.";
    return;
  }

  let keywords = {
  "happy": [
    "happy",
    "joy",
    "dance",
    "party",
    "pop",
    "fun"
  ],
  "relaxed": [
    "relax",
    "calm",
    "peace",
    "ambient",
    "soft"
  ],
  "energetic": [
    "energy",
    "rock",
    "workout",
    "dance",
    "power"
  ],
  "focused": [
    "focus",
    "study",
    "instrumental",
    "piano"
  ],
  "calm": [
    "calm",
    "ambient",
    "soft",
    "peace"
  ],
  "studying": [
    "study",
    "focus",
    "instrumental",
    "piano",
    "classical"
  ],
  "working": [
    "focus",
    "instrumental",
    "ambient"
  ],
  "resting": [
    "rest",
    "calm",
    "sleep",
    "soft"
  ],
  "exercising": [
    "workout",
    "energy",
    "rock",
    "fitness",
    "training"
  ],
  "creating": [
    "creative",
    "instrumental",
    "jazz",
    "ambient"
  ]
};
  const preferencesReady = fetch("data/preferences.json", { credentials: "same-origin" })
    .then(response => { if (!response.ok) throw new Error("Catalog unavailable"); return response.json(); })
    .then(data => {
      if (!Object.keys(keywords).every(key => Array.isArray(data[key]) && data[key].every(word => typeof word === "string" && word.length > 0))) throw new Error("Invalid catalog");
      keywords = data;
    })
    .catch(() => { status.textContent = "Using built-in recommendation rules (catalog unavailable)."; });
  document.addEventListener("librarychange", () => {
    results.replaceChildren();
    status.textContent = "Library changed. Generate fresh recommendations.";
  });

  function calculateScore(track, searchWords) {
    const title = String(track.title || "").toLowerCase();
    const artist = String(track.artist || "").toLowerCase();

    return searchWords.reduce((score, word) => {
      let points = 0;

      if (title.includes(word)) points += 2;
      if (artist.includes(word)) points += 1;

      return score + points;
    }, 0);
  }

  function getReason(track, mood, activity, score) {
    if (score === 0) {
      return "Alternative suggestion from your music library.";
    }

    const moodWords = keywords[mood] || [mood];
    const activityWords = keywords[activity] || [activity];

    const text =
      `${track.title || ""} ${track.artist || ""}`.toLowerCase();

    const reasons = [];

    if (moodWords.some(word => text.includes(word))) {
      reasons.push(`has keywords associated with your ${mood} mood`);
    }

    if (activityWords.some(word => text.includes(word))) {
      reasons.push(`has keywords associated with your ${activity} activity`);
    }

    return reasons.length
      ? `Recommended because it ${reasons.join(" and ")}.`
      : "Recommended based on your selected preferences.";
  }

  function displayRecommendations(tracks, mood, activity) {
    results.replaceChildren();

    const heading = document.createElement("h3");
    heading.textContent = "Your Recommended Playlist";

    const description = document.createElement("p");
    description.textContent =
      `Music selected for your ${mood} mood and ${activity} activity.`;

    results.append(heading, description);

    tracks.forEach((track, index) => {
      const card = document.createElement("article");
      card.className = "recommendation-track";

      const title = document.createElement("h4");
      title.textContent =
        `${index + 1}. ${track.title || "Unknown title"}`;

      const artist = document.createElement("p");
      artist.textContent =
        `Artist: ${track.artist || "Unknown artist"}`;

      const reason = document.createElement("p");
      reason.textContent = track.reason;

      const button = document.createElement("button");
      button.type = "button";
      button.className = "primary-button";
      button.textContent = "Play this song";

      button.addEventListener("click", async () => {
        button.disabled = true;
        button.textContent = "Loading...";

        try {
          if (!await player.playTrack(track.index)) throw new Error("Playback unavailable");

          status.textContent =
            `Now playing: ${track.title || "Selected song"}`;
        } catch (error) {
          console.error("Playback error:", error);

          status.textContent =
            "Unable to play this song. Please try again.";
        } finally {
          button.disabled = false;
          button.textContent = "Play this song";
        }
      });

      card.append(title, artist, reason, button);
      results.append(card);
    });

    status.textContent =
      `${tracks.length} music recommendations generated successfully.`;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    await preferencesReady;

    const mood = moodSelect.value.toLowerCase().trim();
    const activity = activitySelect.value.toLowerCase().trim();

    if (!["focused", "relaxed", "happy", "energetic", "calm"].includes(mood) || !["studying", "working", "resting", "exercising", "creating"].includes(activity) || !Object.hasOwn(keywords, mood) || !Object.hasOwn(keywords, activity)) {
      results.replaceChildren();
      status.textContent =
        "Please select your mood and activity.";
      return;
    }

    try {
      const tracks = player.getTracks();

      if (!Array.isArray(tracks) || tracks.length === 0) {
        results.textContent =
          "Add music to your playlist before requesting recommendations.";

        status.textContent = "No music available.";
        return;
      }

      const searchWords = [...new Set([
        ...(keywords[mood] || [mood]),
        ...(keywords[activity] || [activity])
      ])];

      const rankedTracks = tracks
        .map((track, index) => ({
          ...track,
          index: Number.isInteger(track.index) ? track.index : index,
          score: calculateScore(track, searchWords)
        }))
        .sort((a, b) => b.score - a.score);

      // Return up to five matches.
      let selectedTracks = rankedTracks.filter(
        track => track.score > 0
      ).slice(0, 5);

      // If there are no matches, show alternative songs.
      if (selectedTracks.length === 0) {
        selectedTracks = rankedTracks.slice(0, 5);
      }

      selectedTracks = selectedTracks.map(track => ({
        ...track,
        reason: getReason(track, mood, activity, track.score)
      }));

      displayRecommendations(
        selectedTracks,
        mood,
        activity
      );

    } catch (error) {
      console.error("Recommendation system error:", error);

      results.replaceChildren();
      status.textContent =
        "An error occurred while generating recommendations.";
    }
  });

  status.textContent =
    "Select your mood and activity to discover music.";
}
