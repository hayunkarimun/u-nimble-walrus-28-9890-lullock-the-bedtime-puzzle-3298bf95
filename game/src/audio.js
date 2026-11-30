// The music box: a slow, gentle tune played entirely with the Web Audio API,
// so the game needs no sound files and no network. One soft note at a time,
// a music-box lullaby in C major, with a faint bell overtone. Volume is set
// from outside every frame, so it fades smoothly as the night deepens.
const LULLABY = [
  523.25, 587.33, 659.25, 783.99, 659.25, 587.33,
  523.25, 0, 440.00, 523.25, 587.33, 659.25,
  783.99, 659.25, 587.33, 523.25, 440.00, 0,
];
const NOTE_SECONDS = 0.95;

export function createMusicBox() {
  let context = null;
  let master = null;
  let enabled = true;
  let timer = null;
  let step = 0;

  function ensureContext() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  function pluck(frequency) {
    if (!context || !master) return;
    const now = context.currentTime;
    const voice = context.createOscillator();
    voice.type = 'sine';
    voice.frequency.value = frequency;
    const bell = context.createOscillator();
    bell.type = 'sine';
    bell.frequency.value = frequency * 3.01;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.5, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
    const bellGain = context.createGain();
    bellGain.gain.setValueAtTime(0, now);
    bellGain.gain.linearRampToValueAtTime(0.08, now + 0.01);
    bellGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
    voice.connect(gain);
    bell.connect(bellGain);
    gain.connect(master);
    bellGain.connect(master);
    voice.start(now);
    bell.start(now);
    voice.stop(now + 2.5);
    bell.stop(now + 1.0);
  }

  function tick() {
    const note = LULLABY[step % LULLABY.length];
    step += 1;
    if (note > 0 && enabled) pluck(note);
  }

  return {
    /** Start the tune. Called from a user gesture, so browsers allow audio. */
    start() {
      if (!ensureContext()) return;
      if (context.state === 'suspended') context.resume();
      if (timer !== null) return;
      tick();
      timer = window.setInterval(tick, NOTE_SECONDS * 1000);
    },
    /** A soft two-note chime when a ring settles into place. */
    chime() {
      if (!context || !enabled) return;
      pluck(1046.5);
      window.setTimeout(() => pluck(1318.5), 260);
    },
    setVolume(value) {
      if (!context || !master) return;
      const target = enabled ? Math.max(0, Math.min(1, value)) : 0;
      master.gain.setTargetAtTime(target, context.currentTime, 0.8);
    },
    setEnabled(value) {
      enabled = value;
      if (!context || !master) return;
      master.gain.setTargetAtTime(value ? 0.3 : 0, context.currentTime, 0.3);
    },
    isEnabled() {
      return enabled;
    },
  };
}
