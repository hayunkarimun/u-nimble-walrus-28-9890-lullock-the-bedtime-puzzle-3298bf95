// The renderer: a dusky sky, stars that clear as the night deepens, three moon
// rings turning slowly around a centre moon that waxes as rings settle, and the
// breathing circle that closes the session. Everything is drawn on one canvas.
import { PHASES, PHASE_LABELS, STEP_DEGREES } from './config.js';

const TAU = Math.PI * 2;

function toRad(degrees) {
  return (degrees * Math.PI) / 180;
}

export function createStars(seed, count) {
  let s = seed >>> 0;
  const next = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const stars = [];
  for (let i = 0; i < count; i += 1) {
    stars.push({ x: next(), y: next() * 0.7, size: 0.6 + next() * 1.5, twinkle: next() * TAU });
  }
  return stars;
}

/** Draw one moon phase glyph: a lit disc with its dark bite taken out. */
const phaseSprites = new Map();
function phaseSprite(phase, radius) {
  const key = `${phase}:${radius}`;
  let sprite = phaseSprites.get(key);
  if (sprite) return sprite;
  const pad = 2;
  const size = (radius + pad) * 2;
  sprite = document.createElement('canvas');
  sprite.width = size;
  sprite.height = size;
  const sctx = sprite.getContext('2d');
  sctx.translate(size / 2, size / 2);
  sctx.beginPath();
  sctx.arc(0, 0, radius, 0, TAU);
  sctx.fillStyle = '#f2ead8';
  sctx.fill();
  // The bite is cut on this sprite's own canvas, never on the sky beneath it.
  // Its centre sits toward the dark edge, so the lit part stays a clean crescent,
  // half or gibbous instead of a ring with a hole in the middle.
  const lit = { new: 0, crescent: 0.25, quarter: 0.5, gibbous: 0.78, full: 1 }[phase];
  if (lit === 0) {
    sctx.strokeStyle = 'rgba(242, 234, 216, 0.35)';
    sctx.lineWidth = 1.5;
    sctx.beginPath();
    sctx.arc(0, 0, radius, 0, TAU);
    sctx.stroke();
  } else if (lit < 1) {
    sctx.globalCompositeOperation = 'destination-out';
    sctx.beginPath();
    sctx.arc(radius * (1.6 - lit * 1.2), 0, Math.max(radius * (1.15 - lit), radius * 0.35), 0, TAU);
    sctx.fill();
  }
  phaseSprites.set(key, sprite);
  return sprite;
}

export function drawPhase(ctx, x, y, radius, phase) {
  const sprite = phaseSprite(phase, radius);
  ctx.drawImage(sprite, x - sprite.width / 2, y - sprite.height / 2);
}

function drawSky(ctx, width, height, dim, stars, timeSeconds) {
  const top = [26 + dim * -14, 24 + dim * -12, 48 + dim * -30];
  const bottom = [74 - dim * 52, 58 - dim * 40, 108 - dim * 76];
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, `rgb(${top[0] | 0},${top[1] | 0},${top[2] | 0})`);
  gradient.addColorStop(1, `rgb(${bottom[0] | 0},${bottom[1] | 0},${bottom[2] | 0})`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  const starAlpha = 0.25 + 0.75 * dim;
  for (const star of stars) {
    const twinkle = 0.7 + 0.3 * Math.sin(timeSeconds * 0.6 + star.twinkle);
    ctx.globalAlpha = starAlpha * twinkle;
    ctx.fillStyle = '#f2ead8';
    ctx.beginPath();
    ctx.arc(star.x * width, star.y * height, star.size, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawStarMarker(ctx, cx, cy, radius) {
  ctx.save();
  ctx.translate(cx, cy - radius - 34);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? 11 : 4.5;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawRing(ctx, disc, cx, cy, selected, timeSeconds) {
  const { radius } = disc;
  ctx.save();
  ctx.strokeStyle = disc.settled
    ? `rgba(255, 233, 168, ${0.55 + disc.glow * 0.45})`
    : 'rgba(242, 234, 216, 0.28)';
  ctx.lineWidth = selected ? 3 : 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 26, 0, TAU);
  ctx.strokeStyle = 'rgba(242, 234, 216, 0.12)';
  ctx.lineWidth = 1;
  ctx.stroke();
  const topIndex = (((-Math.round(disc.angle / STEP_DEGREES)) % PHASES.length) + PHASES.length) % PHASES.length;
  for (let i = 0; i < PHASES.length; i += 1) {
    const angle = toRad(disc.angle + i * STEP_DEGREES - 90);
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    const isTop = i === topIndex;
    const isTarget = PHASES[i] === disc.target;
    drawPhase(ctx, x, y, isTop ? 15 : 11, PHASES[i]);
    if (isTarget) {
      ctx.strokeStyle = 'rgba(255, 233, 168, 0.85)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, 19, 0, TAU);
      ctx.stroke();
    }
  }
  if (selected && !disc.settled) {
    const pulse = 0.35 + 0.15 * Math.sin(timeSeconds * 1.4);
    ctx.strokeStyle = `rgba(255, 233, 168, ${pulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 8, 0, TAU);
    ctx.setLineDash([4, 10]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

function drawCentreMoon(ctx, cx, cy, progress) {
  const lit = 0.2 + 0.8 * progress;
  ctx.save();
  ctx.shadowColor = 'rgba(242, 234, 216, 0.5)';
  ctx.shadowBlur = 26;
  drawPhase(ctx, cx, cy, 44, lit > 0.9 ? 'full' : lit > 0.6 ? 'gibbous' : lit > 0.35 ? 'quarter' : 'crescent');
  ctx.restore();
  ctx.fillStyle = 'rgba(242, 234, 216, 0.75)';
  ctx.font = 'italic 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('tonight', cx, cy + 68);
}

/** The breathing circle: grows as you breathe in, rests, shrinks as you breathe out. */
export function drawBreath(ctx, width, height, breathPhase, breathT) {
  const cx = width / 2;
  const cy = height / 2 + 40;
  let radius = 46;
  if (breathPhase === 'in') radius = 46 + 74 * breathT;
  else if (breathPhase === 'hold') radius = 120;
  else if (breathPhase === 'out') radius = 120 - 74 * breathT;
  ctx.save();
  ctx.strokeStyle = 'rgba(242, 234, 216, 0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = 'rgba(242, 234, 216, 0.12)';
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function createRenderer(canvas, stars) {
  const ctx = canvas.getContext('2d');
  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.floor(canvas.clientWidth * ratio);
    canvas.height = Math.floor(canvas.clientHeight * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  return {
    drawPuzzle(state, dim, timeSeconds) {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const cx = width / 2;
      const cy = height / 2 + 30;
      drawSky(ctx, width, height, dim, stars, timeSeconds);
      drawCentreMoon(ctx, cx, cy, state.progress);
      for (const disc of state.moons.discs) drawRing(ctx, disc, cx, cy, state.moons.discs.indexOf(disc) === state.moons.selected, timeSeconds);
      drawStarMarker(ctx, cx, cy, state.moons.discs[0].radius);
      ctx.fillStyle = 'rgba(242, 234, 216, 0.8)';
      ctx.font = '13px Georgia, serif';
      ctx.textAlign = 'center';
      const selected = state.moons.discs[state.moons.selected];
      ctx.fillText(`ring ${state.moons.selected + 1} of 3 — find the ${PHASE_LABELS[selected.target]}`, cx, height - 26);
    },
    drawBreath(dim, breathPhase, breathT, timeSeconds) {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      drawSky(ctx, width, height, dim, stars, timeSeconds);
      drawBreath(ctx, width, height, breathPhase, breathT);
    },
    drawTitle(dim, timeSeconds, moons) {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      drawSky(ctx, width, height, dim, stars, timeSeconds);
      const cx = width / 2;
      const cy = height / 2 + 30;
      // The puzzle is visible behind the title, set a little lower so the
      // rings clear the heading and the Begin button.
      const cyTitle = cy + 62;
      for (const disc of moons.discs) drawRing(ctx, disc, cx, cyTitle, false, timeSeconds);
      drawCentreMoon(ctx, cx, cyTitle, 0);
    },
  };
}
