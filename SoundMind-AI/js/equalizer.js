
export function initializeEqualizer(player) {
  const audio = player.getAudioElement();
  const controls = document.querySelectorAll("[data-eq]");
  const status = document.querySelector("#equalizer-status");

  const AudioContextClass =
    window.AudioContext || window.webkitAudioContext;

  if (!AudioContextClass) {
    status.textContent = "Web Audio API is not supported by this browser.";
    return;
  }

  let audioContext;

  try {
    audioContext = new AudioContextClass();

    const source = audioContext.createMediaElementSource(audio);

    const bass = audioContext.createBiquadFilter();
    bass.type = "lowshelf";
    bass.frequency.value = 250;

    const mid = audioContext.createBiquadFilter();
    mid.type = "peaking";
    mid.frequency.value = 1000;
    mid.Q.value = 1;

    const treble = audioContext.createBiquadFilter();
    treble.type = "highshelf";
    treble.frequency.value = 4000;

    source.connect(bass);
    bass.connect(mid);
    mid.connect(treble);
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 128;
    treble.connect(analyser);
    analyser.connect(audioContext.destination);
    
// AUDIO VISUALIZER
const canvas = document.querySelector("#audio-visualizer");
const canvasContext = canvas?.getContext("2d");

if (canvas && canvasContext) {
  const frequencyData = new Uint8Array(analyser.frequencyBinCount);
  const barCount = 32;
  
  function drawVisualizer() {
    requestAnimationFrame(drawVisualizer);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || audio.paused || document.hidden) {
      canvasContext.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    
    analyser.getByteFrequencyData(frequencyData);

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    canvasContext.clearRect(0, 0, width, height);

    const gap = 4;
    const barWidth = (width - gap * (barCount - 1)) / barCount;

    for (let i = 0; i < barCount; i++) {
      const value = frequencyData[i] / 255;
      const barHeight = Math.max(3, value * height);

      const gradient = canvasContext.createLinearGradient(
        0, height, 0, height - barHeight
      );

      gradient.addColorStop(0, "#7c3aed");
      gradient.addColorStop(1, "#22d3ee");

      canvasContext.fillStyle = gradient;

      canvasContext.fillRect(
        i * (barWidth + gap),
        height - barHeight,
        barWidth,
        barHeight
      );
    }
  }

  drawVisualizer();
}


    const filters = { bass, mid, treble };

    controls.forEach((control) => {
      control.addEventListener("input", async () => {
        const band = control.dataset.eq;
        const value = Number(control.value);
        const output = document.querySelector(`#${band}-value`);

        filters[band].gain.value = value;
        output.textContent = `${value} dB`;

        if (audioContext.state === "suspended") {
          await audioContext.resume();
        }

        status.textContent = `${band.toUpperCase()} adjusted to ${value} dB.`;
      });
    });

    audio.addEventListener("play", async () => {
      if (audioContext.state === "suspended") {
        await audioContext.resume();
      }
    });

    status.textContent = "Equalizer ready. Play music to test the sound.";
  } catch (error) {
    status.textContent = "Could not initialize the audio equalizer.";
    console.error("Equalizer error:", error);
  }
}
