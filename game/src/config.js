// Lullock config: one slow session, three moon rings, no score, no timer, no fail state.
// Tonight's phase sequence, outer ring to inner ring: crescent, half, full.
export const PHASES = [
  'new', 'crescent', 'quarter', 'gibbous',
  'full', 'gibbous', 'quarter', 'crescent',
];
export const PHASE_LABELS = {
  new: 'new moon', crescent: 'crescent moon', quarter: 'half moon',
  gibbous: 'gibbous moon', full: 'full moon',
};
export const RING_TARGETS = ['crescent', 'quarter', 'full'];
export const RING_RADII = [196, 146, 96];
export const STEP_DEGREES = 45;
export const SETTLE_DEGREES = 7;
export const MAX_TURN_DEGREES_PER_SECOND = 42;
export const KEY_TURN_DEGREES_PER_SECOND = 26;
export const SNAP_DEGREES = 12;
export const DIM_START = 0.10;
export const DIM_END = 0.82;
export const BREATH_COUNT = 3;
export const BREATH_IN_SECONDS = 4;
export const BREATH_HOLD_SECONDS = 2;
export const BREATH_OUT_SECONDS = 5;
export const MUSIC_START_VOLUME = 0.42;
export const MUSIC_END_VOLUME = 0.05;
export const TITLE = 'Lullock';
