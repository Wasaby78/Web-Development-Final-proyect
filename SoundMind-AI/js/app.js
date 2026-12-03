
import { initializePlayer } from "./player.js";
import { initializeVoiceControl } from "./voice-control.js";
import { initializeRecommendations } from "./recommendations.js";
import { initializeEqualizer } from "./equalizer.js";

document.addEventListener("DOMContentLoaded", () => {
  try {
    const player = initializePlayer();

    if (!player) {
      console.error(
        "SoundMind AI: The music player could not be initialized."
      );
      return;
    }

    initializeVoiceControl(player);
    initializeRecommendations(player);
    initializeEqualizer(player);

    console.log("SoundMind AI initialized successfully.");
  } catch (error) {
    console.error("SoundMind AI initialization error:", error);
  }
});
