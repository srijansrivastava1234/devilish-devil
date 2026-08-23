// Retro 8-bit Audio Synthesizer using Web Audio API

let audioCtx: AudioContext | null = null;
let bgmInterval: any = null;
let bgmStep = 0;
let isMuted = localStorage.getItem("devil_muted") === "true";

function getAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  return audioCtx;
}

export const audioManager = {
  isMuted: () => isMuted,
  setMuted: (muted: boolean) => {
    isMuted = muted;
    localStorage.setItem("devil_muted", String(muted));
    if (muted) {
      audioManager.stopBGM();
    } else {
      audioManager.startBGM();
    }
  },

  playJump: () => {
    if (isMuted) return;
    try {
      const ctx = getAudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "square";
      osc.frequency.setValueAtTime(150, ctx.currentTime);
      // Sweep pitch up rapidly
      osc.frequency.exponentialRampToValueAtTime(600, ctx.currentTime + 0.15);

      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.16);
    } catch (e) {
      console.warn("Audio error:", e);
    }
  },

  playDeath: () => {
    if (isMuted) return;
    try {
      const ctx = getAudioContext();
      // Low frequency square wave dropping rapidly + noise simulation
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(300, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + 0.35);

      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    } catch (e) {
      console.warn("Audio error:", e);
    }
  },

  playClear: () => {
    if (isMuted) return;
    try {
      const ctx = getAudioContext();
      const now = ctx.currentTime;
      const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50]; // C arpeggio

      notes.forEach((freq, index) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = "triangle";
        osc.frequency.value = freq;

        const startTime = now + index * 0.08;
        gain.gain.setValueAtTime(0, now);
        gain.gain.setValueAtTime(0.08, startTime);
        gain.gain.exponentialRampToValueAtTime(0.005, startTime + 0.25);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + 0.3);
      });
    } catch (e) {
      console.warn("Audio error:", e);
    }
  },

  playZone: () => {
    if (isMuted) return;
    try {
      const ctx = getAudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(400, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(200, ctx.currentTime + 0.1);

      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    } catch (e) {
      console.warn("Audio error:", e);
    }
  },

  playClick: () => {
    if (isMuted) return;
    try {
      const ctx = getAudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(800, ctx.currentTime);

      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.04);
    } catch (e) {
      console.warn("Audio error:", e);
    }
  },

  startBGM: () => {
    if (isMuted) return;
    if (bgmInterval) return;

    try {
      const ctx = getAudioContext();

      // Simple chiptune arpeggiator/bass loop
      // Notes: C3, Eb3, G3, Bb3, F3, Ab3, C4, G3
      const bassNotes = [130.81, 155.56, 196.00, 233.08, 174.61, 207.65, 261.63, 196.00];
      const melodyNotes = [
        261.63, 311.13, 392.00, 466.16,
        349.23, 415.30, 523.25, 392.00,
        392.00, 466.16, 523.25, 587.33,
        466.16, 392.00, 349.23, 311.13
      ];

      bgmStep = 0;
      bgmInterval = setInterval(() => {
        try {
          if (ctx.state === "suspended") return;
          const now = ctx.currentTime;

          // Bass Note
          const bassOsc = ctx.createOscillator();
          const bassGain = ctx.createGain();
          bassOsc.type = "triangle";
          bassOsc.frequency.value = bassNotes[bgmStep % bassNotes.length];
          bassGain.gain.setValueAtTime(0.04, now);
          bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
          bassOsc.connect(bassGain);
          bassGain.connect(ctx.destination);
          bassOsc.start(now);
          bassOsc.stop(now + 0.23);

          // Melody Note (every other step)
          if (bgmStep % 2 === 0) {
            const melOsc = ctx.createOscillator();
            const melGain = ctx.createGain();
            melOsc.type = "square";
            melOsc.frequency.value = melodyNotes[(bgmStep / 2) % melodyNotes.length];
            melGain.gain.setValueAtTime(0.02, now);
            melGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
            melOsc.connect(melGain);
            melGain.connect(ctx.destination);
            melOsc.start(now);
            melOsc.stop(now + 0.16);
          }

          bgmStep++;
        } catch (err) {
          console.warn("BGM scheduler error:", err);
        }
      }, 250); // 240 BPM eighth notes (each tick is 250ms)
    } catch (e) {
      console.warn("Failed to start BGM:", e);
    }
  },

  stopBGM: () => {
    if (bgmInterval) {
      clearInterval(bgmInterval);
      bgmInterval = null;
    }
  }
};
