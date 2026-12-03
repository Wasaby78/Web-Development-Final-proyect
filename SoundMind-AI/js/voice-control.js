export function initializeVoiceControl(player) {
  // 1. Select HTML elements
  const button = document.querySelector("#voice-button");
  const status = document.querySelector("#voice-status");
  const transcript = document.querySelector("#voice-transcript");

  // 2. Validate required DOM elements
  if (!button || !status || !transcript) {
    console.error(
      "SoundMind AI: Voice control elements were not found in the HTML."
    );
    return;
  }

  // 3. Validate the music player methods
  const requiredMethods = [
    "play",
    "pause",
    "next",
    "previous",
    "changeVolume"
  ];

  const playerIsValid =
    player &&
    requiredMethods.every(
      (method) => typeof player[method] === "function"
    );

  if (!playerIsValid) {
    status.textContent =
      "Voice control is unavailable because the music player is not ready.";

    button.disabled = true;

    console.error(
      "SoundMind AI: Invalid music player methods."
    );
    return;
  }

  // 4. Check browser speech recognition support
  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    status.textContent =
      "Voice recognition is not supported in this browser. Use the player buttons instead.";

    button.disabled = true;
    return;
  }

  // 5. Configure speech recognition
  const recognition = new SpeechRecognition();

  recognition.lang = "en-US";
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  // 6. Track recognition state
  let isListening = false;

  const defaultButtonText = "Start voice control";

  function updateStatus(message) {
    status.textContent = message;
  }

  function resetButton() {
    isListening = false;
    button.disabled = false;
    button.textContent = defaultButtonText;
  }

  // 7. Execute recognized commands
  function executeCommand(command) {
    const normalizedCommand = command
      .toLowerCase()
      .trim()
      .replace(/[.!?,]/g, "")
      .replace(/\s+/g, " ");

    // Exact commands help prevent accidental activation
    const commands = [
      {
        patterns: ["play", "resume", "start music"],
        action: () => player.play(),
        message: "Command recognized: play."
      },
      {
        patterns: ["pause", "stop", "pause music", "stop music"],
        action: () => player.pause(),
        message: "Command recognized: pause."
      },
      {
        patterns: ["next", "next song", "next track"],
        action: () => player.next(),
        message: "Command recognized: next track."
      },
      {
        patterns: [
          "previous",
          "previous song",
          "previous track",
          "go back"
        ],
        action: () => player.previous(),
        message: "Command recognized: previous track."
      },
      {
        patterns: ["volume up", "increase volume"],
        action: () => player.changeVolume(0.1),
        message: "Command recognized: volume up."
      },
      {
        patterns: ["volume down", "decrease volume"],
        action: () => player.changeVolume(-0.1),
        message: "Command recognized: volume down."
      }
    ];

    const matchedCommand = commands.find((item) =>
      item.patterns.includes(normalizedCommand)
    );

    if (!matchedCommand) {
      updateStatus(
        "Command not recognized. Try: play, pause, next, previous, volume up or volume down."
      );
      return;
    }

    try {
      matchedCommand.action();
      updateStatus(matchedCommand.message);
    } catch (error) {
      console.error("Voice command execution error:", error);

      updateStatus(
        "The command could not be completed. Please try again."
      );
    }
  }

  // 8. Start voice recognition
  button.addEventListener("click", () => {
    if (isListening) {
      return;
    }

    try {
      recognition.start();

      isListening = true;
      button.disabled = true;
      button.textContent = "Listening...";

      updateStatus("Listening... Speak a command in English.");
      transcript.textContent = "";
    } catch (error) {
      console.error("Speech recognition start error:", error);

      updateStatus(
        "Unable to start voice recognition. Please try again."
      );

      resetButton();
    }
  });

  // 9. Handle recognized speech
  recognition.addEventListener("result", (event) => {
    if (!event.results || !event.results.length) {
      updateStatus("No speech was detected. Please try again.");
      return;
    }

    const spokenText = event.results[0][0].transcript.trim();

    // Safe DOM output: never interpret speech as HTML
    transcript.textContent = `Heard: "${spokenText}"`;

    executeCommand(spokenText);
  });

  // 10. Handle recognition errors
  recognition.addEventListener("error", (event) => {
    const errorMessages = {
      "not-allowed":
        "Microphone permission was denied. Please allow microphone access.",
      "service-not-allowed":
        "The browser does not allow the speech recognition service.",
      "no-speech":
        "No speech was detected. Please speak and try again.",
      "audio-capture":
        "No microphone was found. Check your microphone connection.",
      "network":
        "A network error occurred during speech recognition.",
      "aborted":
        "Voice recognition was stopped."
    };

    updateStatus(
      errorMessages[event.error] ||
      "Voice recognition error. Please try again."
    );

    resetButton();
  });

  // 11. Handle recognition completion
  recognition.addEventListener("end", () => {
    resetButton();
  });

  // 12. Initial status
  button.disabled = false;
  button.textContent = defaultButtonText;

  updateStatus("Voice control is ready. Press the button to start.");
}
