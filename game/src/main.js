// Lullock boot and the one loop: title, play, breathing cue, good night.
// The world advances in fixed 1/60 s steps. Dragging or the arrow keys turn the
// selected ring at a gentle pace; settling a ring dims the sky and quiets the
// music box a little more. When the third ring settles, the puzzle gives way to
// three slow breaths, then good night. No score, no timer, no fail state.
//
// ?seed=N fixes the starting rings. ?shot=start|play|end stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady.
import { BREATH_COUNT, BREATH_HOLD_SECONDS, BREATH_IN_SECONDS, BREATH_OUT_SECONDS, PHASE_LABELS } from './config.js';
import { createMusicBox } from './audio.js';
import { dimAmount, musicVolume, nightWords } from './dim.js';
import { createInput, ACTION_CONFIRM } from './input.js';
import { createMoons, fadeGlows, nightProgress, settledCount, settleDiscIfClose, turnDiscTowards } from './moons.js';
import { createRenderer, createStars } from './render.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const titleEl = document.getElementById('title');
const subtitleEl = document.getElementById('subtitle');
const hintEl = document.getElementById('hint');
const phaseLine = document.getElementById('phaseLine');
const nightLine = document.getElementById('nightLine');
const beginBtn = document.getElementById('beginBtn');
const againBtn = document.getElementById('againBtn');
const breathLine = document.getElementById('breathLine');
const goodnightEl = document.getElementById('goodnight');
const soundBtn = document.getElementById('soundBtn');

const moons = createMoons(seed);
const stars = createStars(seed, 90);
const renderer = createRenderer(canvas, stars);
const music = createMusicBox();

const game = {
  moons,
  screen: 'title',
  progress: 0,
  elapsed: 0,
  breathIndex: 0,
  breathPhase: 'in',
  breathT: 0,
  time: 0,
};
// Test hook only: lets a local playtest read progress, screen and dim state.
window.__lullock = game;

function announce(message) {
  status.textContent = message;
}

function showPlayHud() {
  titleEl.hidden = true;
  subtitleEl.hidden = true;
  hintEl.hidden = true;
  beginBtn.hidden = true;
  againBtn.hidden = true;
  breathLine.hidden = true;
  goodnightEl.hidden = true;
  phaseLine.hidden = false;
  nightLine.hidden = false;
}

function showTitleHud() {
  titleEl.hidden = false;
  subtitleEl.hidden = false;
  hintEl.hidden = false;
  beginBtn.hidden = false;
  againBtn.hidden = true;
  breathLine.hidden = true;
  goodnightEl.hidden = true;
  phaseLine.hidden = true;
  nightLine.hidden = true;
}

function showBreathHud() {
  titleEl.hidden = true;
  subtitleEl.hidden = true;
  hintEl.hidden = true;
  beginBtn.hidden = true;
  againBtn.hidden = true;
  phaseLine.hidden = true;
  nightLine.hidden = true;
  breathLine.hidden = false;
  goodnightEl.hidden = true;
}

function showGoodnightHud() {
  breathLine.hidden = true;
  goodnightEl.hidden = false;
  againBtn.hidden = false;
}

function updateHudText() {
  const selected = moons.discs[moons.selected];
  phaseLine.textContent = selected.settled
    ? `the ${PHASE_LABELS[selected.target]} rests under the star — softly done`
    : `ring ${moons.selected + 1} of 3 — turn it until the ${PHASE_LABELS[selected.target]} rests under the star`;
  nightLine.textContent = `${nightWords(game.progress)} · ${settledCount(moons)} of 3 phases settled`;
}

function startSession() {
  music.start();
  game.screen = 'play';
  showPlayHud();
  updateHudText();
  announce('Playing. Turn each ring until tonight’s phase rests under the star.');
}

function beginBreathing() {
  game.screen = 'breathe';
  game.breathIndex = 0;
  game.breathPhase = 'in';
  game.breathT = 0;
  showBreathHud();
  announce('All three phases settled. Breathe with the circle, slowly.');
}

function stepBreath(dt) {
  game.breathT += dt;
  const phaseSeconds = game.breathPhase === 'in'
    ? BREATH_IN_SECONDS
    : game.breathPhase === 'hold' ? BREATH_HOLD_SECONDS : BREATH_OUT_SECONDS;
  if (game.breathT < phaseSeconds) return;
  game.breathT = 0;
  if (game.breathPhase === 'in') game.breathPhase = 'hold';
  else if (game.breathPhase === 'hold') game.breathPhase = 'out';
  else {
    game.breathIndex += 1;
    if (game.breathIndex >= BREATH_COUNT) {
      game.screen = 'goodnight';
      showGoodnightHud();
      announce('Good night. Sleep well.');
      return;
    }
    game.breathPhase = 'in';
  }
}

function breathWords() {
  if (game.screen !== 'breathe') return '';
  if (game.breathPhase === 'in') return 'Breathe in…';
  if (game.breathPhase === 'hold') return 'Hold… softly';
  return 'Breathe out…';
}

function step(dt) {
  game.time += dt;
  if (game.screen === 'play') {
    game.elapsed += dt;
    const input = game.input;
    const dragTarget = input.dragTarget();
    if (dragTarget !== null) {
      turnDiscTowards(moons.discs[moons.selected], dragTarget, dt);
    } else {
      const keyTurn = input.keyTurn();
      if (keyTurn !== 0) {
        const disc = moons.discs[moons.selected];
        turnDiscTowards(disc, disc.angle + keyTurn * dt, dt);
      }
    }
    for (const disc of moons.discs) {
      if (settleDiscIfClose(disc)) {
        music.chime();
        game.progress = nightProgress(moons);
        updateHudText();
        announce(`A phase settled. ${settledCount(moons)} of 3.`);
        if (game.progress >= 1) beginBreathing();
      }
    }
    fadeGlows(moons, dt);
    music.setVolume(musicVolume(game.progress, game.elapsed));
  } else if (game.screen === 'breathe') {
    game.elapsed += dt;
    stepBreath(dt);
    breathLine.textContent = breathWords();
    music.setVolume(musicVolume(1, game.elapsed) * 0.6);
  }
}

function draw() {
  const dim = dimAmount(game.progress, game.elapsed);
  if (game.screen === 'title') renderer.drawTitle(dim, game.time, moons);
  else if (game.screen === 'play') renderer.drawPuzzle(game, dim, game.time);
  else {
    // breathT counts seconds; the renderer wants the phase's fraction, 0 to 1.
    const phaseSeconds = game.breathPhase === 'in'
      ? BREATH_IN_SECONDS
      : game.breathPhase === 'hold' ? BREATH_HOLD_SECONDS : BREATH_OUT_SECONDS;
    renderer.drawBreath(dim, game.breathPhase, Math.min(1, game.breathT / phaseSeconds), game.time);
  }
}

function runShot(name) {
  const screen = stageShot(name, game);
  if (screen === 'play') {
    showPlayHud();
    updateHudText();
  } else if (screen === 'breathe') {
    showBreathHud();
    breathLine.textContent = breathWords();
  } else {
    showTitleHud();
  }
  let painted = 0;
  function paint() {
    draw();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, moons, () => music.start());
  game.input = input;
  let last = performance.now();
  let accumulator = 0;

  beginBtn.addEventListener('click', () => {
    music.start();
    startSession();
  });
  againBtn.addEventListener('click', () => {
    const fresh = createMoons(Math.floor(Math.random() * 4294967296));
    moons.discs = fresh.discs;
    moons.selected = 1;
    game.progress = 0;
    game.elapsed = 0;
    startSession();
  });
  soundBtn.addEventListener('click', () => {
    music.setEnabled(!music.isEnabled());
    soundBtn.textContent = music.isEnabled() ? 'sound: on' : 'sound: off';
  });

  showTitleHud();
  announce('Lullock. Press Begin the night, or Space, to start.');

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    if (game.input.takeActions() & ACTION_CONFIRM) {
      if (game.screen === 'title') startSession();
      else if (game.screen === 'goodnight') againBtn.click();
    }
    while (accumulator >= STEP && (game.screen === 'play' || game.screen === 'breathe')) {
      step(STEP);
      accumulator -= STEP;
    }
    if (game.screen === 'title' || game.screen === 'goodnight') {
      game.time += Math.min(accumulator, MAX_FRAME);
      accumulator = 0;
    }
    draw();
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
