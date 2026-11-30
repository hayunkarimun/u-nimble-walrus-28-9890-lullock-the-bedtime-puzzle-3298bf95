// Input: drag a ring to turn it slowly, click a ring to choose it, or use the
// arrow keys. Nothing here is fast: a drag only sets where the ring is heading,
// and the ring itself turns at its gentle capped pace in moons.js.
import { KEY_TURN_DEGREES_PER_SECOND } from './config.js';

export const ACTION_CONFIRM = 1;

export function createInput(canvas, moons, onFirstGesture) {
  let dragging = false;
  let lastAngle = 0;
  let wantedAngle = null;
  let keys = 0;
  let confirmQueued = false;
  let gestured = false;

  function pointerAngle(event) {
    const rect = canvas.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2 + 30;
    return {
      angle: (Math.atan2(event.clientY - cy, event.clientX - cx) * 180) / Math.PI + 90,
      distance: Math.hypot(event.clientX - cx, event.clientY - cy),
    };
  }

  function pickRing(distance) {
    let best = 0;
    let bestGap = Infinity;
    moons.discs.forEach((disc, index) => {
      const gap = Math.abs(disc.radius - distance);
      if (gap < bestGap) {
        bestGap = gap;
        best = index;
      }
    });
    return best;
  }

  function gesture() {
    if (!gestured) {
      gestured = true;
      onFirstGesture();
    }
  }

  canvas.addEventListener('pointerdown', (event) => {
    gesture();
    const { angle, distance } = pointerAngle(event);
    moons.selected = pickRing(distance);
    dragging = true;
    lastAngle = angle;
    wantedAngle = moons.discs[moons.selected].angle;
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add('dragging');
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const { angle } = pointerAngle(event);
    let delta = angle - lastAngle;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    lastAngle = angle;
    wantedAngle = (wantedAngle ?? moons.discs[moons.selected].angle) + delta;
  });

  function endDrag() {
    dragging = false;
    wantedAngle = null;
    canvas.classList.remove('dragging');
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      gesture();
      keys = event.key === 'ArrowLeft' ? -1 : 1;
      event.preventDefault();
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      gesture();
      const next = (moons.selected + (event.key === 'ArrowDown' ? 1 : 2)) % 3;
      moons.selected = next;
      event.preventDefault();
    } else if (event.key === ' ' || event.key === 'Enter') {
      gesture();
      confirmQueued = true;
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') keys = 0;
  });

  return {
    /** Degrees per second the keys are asking for, 0 when no key is held. */
    keyTurn() {
      return keys * KEY_TURN_DEGREES_PER_SECOND;
    },
    /** The angle the pointer drag is heading for, or null when not dragging. */
    dragTarget() {
      return dragging ? wantedAngle : null;
    },
    takeActions() {
      const actions = confirmQueued ? ACTION_CONFIRM : 0;
      confirmQueued = false;
      return actions;
    },
  };
}
