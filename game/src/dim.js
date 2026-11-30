// The wind-down: how dark the sky gets and how quiet the music-box gets as the
// night deepens. Both move only with progress, never in a jump, so the session
// dims and quiets gradually from its bright opening to its dark, hushed close.
import { DIM_START, DIM_END, MUSIC_START_VOLUME, MUSIC_END_VOLUME } from './config.js';

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

/** 0 at the bright opening, 1 when every ring has settled. */
export function nightDepth(progress, elapsedSeconds) {
  const slowDrift = Math.min(0.08, elapsedSeconds * 0.0006);
  return clamp01(progress + slowDrift);
}

/** Darkness laid over the sky: 0.10 at the start, 0.82 at the close. */
export function dimAmount(progress, elapsedSeconds) {
  const depth = nightDepth(progress, elapsedSeconds);
  return DIM_START + (DIM_END - DIM_START) * depth;
}

/** Music-box volume: full and gentle at the start, a whisper at the close. */
export function musicVolume(progress, elapsedSeconds) {
  const depth = nightDepth(progress, elapsedSeconds);
  return MUSIC_START_VOLUME + (MUSIC_END_VOLUME - MUSIC_START_VOLUME) * depth;
}

/** Stars grow clearer as the sky darkens. */
export function starBrightness(progress, elapsedSeconds) {
  return 0.25 + 0.75 * nightDepth(progress, elapsedSeconds);
}

/** Words for how deep the night is, shown under the puzzle. */
export function nightWords(progress) {
  if (progress <= 0) return 'dusk — the night is just beginning';
  if (progress < 0.34) return 'the evening settles';
  if (progress < 0.67) return 'the night deepens';
  if (progress < 1) return 'nearly asleep — one phase left';
  return 'the night is still';
}
