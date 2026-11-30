// The moon rings: what the player turns, and how a ring settles.
// Each ring carries the eight phases around its rim. Turning a ring is gentle by
// design: the angle eases toward where the hand points, never faster than
// MAX_TURN_DEGREES_PER_SECOND, and a ring near its target snaps softly into place.
import {
  PHASES, RING_RADII, RING_TARGETS, STEP_DEGREES, SETTLE_DEGREES,
  MAX_TURN_DEGREES_PER_SECOND, SNAP_DEGREES,
} from './config.js';

const TAU = Math.PI * 2;

export function createMoons(seed) {
  let s = seed >>> 0;
  const next = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const discs = RING_TARGETS.map((target, index) => {
    // Start each ring a few whole steps away from its target, never on it.
    const targetIndex = PHASES.indexOf(target);
    const offset = 2 + Math.floor(next() * 4);
    const startIndex = (targetIndex + offset) % PHASES.length;
    return {
      radius: RING_RADII[index],
      target,
      targetIndex,
      angle: startIndex * STEP_DEGREES,
      goalAngle: 0,
      settled: false,
      glow: 0,
    };
  });
  return { discs, selected: 1 };
}

/** Smallest signed difference between two angles, in degrees. */
export function angleDelta(a, b) {
  let d = (a - b) % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

/** The phase currently resting under the star marker at the top of a ring. */
export function phaseAtTop(disc) {
  const index = Math.round(-disc.angle / STEP_DEGREES) % PHASES.length;
  return PHASES[(index + PHASES.length) % PHASES.length];
}

/** Ease a ring toward `wanted` degrees, capped at the gentle turn speed. */
export function turnDiscTowards(disc, wanted, dtSeconds) {
  if (disc.settled) return;
  const maxStep = MAX_TURN_DEGREES_PER_SECOND * dtSeconds;
  const delta = angleDelta(wanted, disc.angle);
  disc.angle += Math.max(-maxStep, Math.min(maxStep, delta));
}

/** Snap a ring home and mark it settled when it rests near its target. */
export function settleDiscIfClose(disc) {
  if (disc.settled) return false;
  const top = phaseAtTop(disc);
  const nearestStep = Math.round(disc.angle / STEP_DEGREES) * STEP_DEGREES;
  if (top === disc.target && Math.abs(angleDelta(disc.angle, nearestStep)) <= SNAP_DEGREES) {
    disc.angle = nearestStep;
    disc.settled = true;
    disc.glow = 1;
    return true;
  }
  return false;
}

/** How far the night has gone: the share of rings settled. */
export function nightProgress(moons) {
  const settled = moons.discs.filter((d) => d.settled).length;
  return settled / moons.discs.length;
}

export function settledCount(moons) {
  return moons.discs.filter((d) => d.settled).length;
}

/** Fade each ring's settle glow a little every frame. */
export function fadeGlows(moons, dtSeconds) {
  for (const disc of moons.discs) {
    if (disc.glow > 0) disc.glow = Math.max(0, disc.glow - dtSeconds * 0.25);
  }
}
