// Screenshot scenes for ?shot=start|play|end. Each stages the real game state
// (no mock art): start is the bright title, play is mid-session with two rings
// settled and the sky half-dimmed, end is the breathing cue mid-breath.
import { nightProgress } from './moons.js';
import { STEP_DEGREES } from './config.js';

/** Settle a ring for real: turn it so its target phase rests under the star. */
function forceSettle(disc) {
  disc.angle = -disc.targetIndex * STEP_DEGREES;
  disc.settled = true;
  disc.glow = 0.6;
}

/** Stage the named scene on the live game object and return its screen name. */
export function stageShot(name, game) {
  const { moons } = game;
  if (name === 'play') {
    // Two rings settled, the third turned most of the way home: a dimmer sky.
    forceSettle(moons.discs[0]);
    forceSettle(moons.discs[1]);
    moons.discs[2].angle = moons.discs[2].angle + 45;
    moons.selected = 2;
    game.screen = 'play';
    game.elapsed = 150;
  } else if (name === 'end') {
    for (const disc of moons.discs) forceSettle(disc);
    game.screen = 'breathe';
    game.breathIndex = 1;
    game.breathPhase = 'in';
    game.breathT = 2.2; // seconds into a 4 s inhale: the circle half-grown
    game.elapsed = 320;
  } else {
    game.screen = 'title';
    game.elapsed = 0;
  }
  game.progress = nightProgress(moons);
  return game.screen;
}
