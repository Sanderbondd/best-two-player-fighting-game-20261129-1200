// Everything the eye sees: a moonlit rooftop, two brawlers drawn from plain canvas shapes,
// health bars, round pips, the timer, and the big banners. The draw is a pure function of
// the world state and the screen, so a staged screenshot is exactly what a real game shows.

import { FIELD, FIGHTER, FONT, PALETTE, ROUNDS_TO_WIN } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.55, PALETTE.skyMid);
  sky.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Stars, placed by a fixed hash so they never twinkle into a different sky.
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 90; i += 1) {
    const x = (i * 197.3) % FIELD.width;
    const y = (i * 89.7) % 300;
    const s = (i % 3) + 1;
    ctx.globalAlpha = 0.25 + ((i * 37) % 10) / 16;
    ctx.fillRect(x, y, s, s);
  }
  ctx.globalAlpha = 1;

  // The moon and its glow.
  ctx.fillStyle = PALETTE.moonGlow;
  ctx.beginPath();
  ctx.arc(1050, 130, 86, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath();
  ctx.arc(1050, 130, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(214, 182, 130, 0.5)';
  ctx.beginPath();
  ctx.arc(1032, 118, 10, 0, Math.PI * 2);
  ctx.arc(1068, 148, 14, 0, Math.PI * 2);
  ctx.arc(1058, 108, 7, 0, Math.PI * 2);
  ctx.fill();

  // Rooftop silhouettes, far then near.
  ctx.fillStyle = PALETTE.far;
  ctx.fillRect(0, 470, 180, 170);
  ctx.fillRect(150, 500, 220, 140);
  ctx.fillRect(960, 490, 320, 150);
  ctx.fillStyle = PALETTE.near;
  ctx.fillRect(0, 540, 120, 100);
  ctx.fillRect(1140, 530, 140, 110);

  // Paper lanterns on poles, swaying gently.
  for (const lx of [150, 1130]) {
    const sway = Math.sin(time * 0.9 + lx) * 4;
    ctx.strokeStyle = '#241a12';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(lx, 470);
    ctx.lineTo(lx + sway, 545);
    ctx.stroke();
    ctx.fillStyle = PALETTE.lanternGlow;
    ctx.beginPath();
    ctx.arc(lx + sway, 560, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.lantern;
    ctx.beginPath();
    ctx.ellipse(lx + sway, 560, 15, 21, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a2e12';
    ctx.fillRect(lx + sway - 15, 552, 30, 3);
    ctx.fillRect(lx + sway - 15, 566, 30, 3);
  }

  // The rooftop floor: planks with a lit front edge.
  ctx.fillStyle = PALETTE.floor;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  ctx.fillStyle = PALETTE.floorLine;
  for (let x = 0; x < FIELD.width; x += 86) ctx.fillRect(x, FIELD.groundY, 3, FIELD.height - FIELD.groundY);
  ctx.fillStyle = PALETTE.floorEdge;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, 5);
}

/** One brawler, drawn from capsules and arcs: body, belt, head, hair, limbs that extend. */
function drawFighter(ctx, f, time) {
  const h = FIGHTER.height;
  const w = FIGHTER.width;
  const x = f.x;
  const feet = f.y;
  const dir = f.facing;
  const bob = f.state === 'idle' ? Math.sin(time * 3 + (f.name === 'EMBER' ? 0 : 2)) * 3 : 0;
  const top = -h + bob * 0.4;
  const flash = f.flash > 0;

  ctx.save();
  // Rotate around the feet, so a lean tilts the body instead of throwing it sideways.
  ctx.translate(x, feet);
  if (f.state === 'ko') {
    // Lying flat, head toward the side that hit them.
    ctx.translate(0, -26);
    ctx.rotate(dir * 0.06);
    ctx.fillStyle = flash ? '#ffffff' : f.dark;
    roundRect(ctx, -w / 2 - 30, -14, w + 60, 28, 12);
    ctx.fill();
    ctx.fillStyle = flash ? '#ffffff' : f.main;
    ctx.beginPath();
    ctx.arc(-w / 2 - 38, -8, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const lean = f.state === 'hit' ? -dir * 0.16 : f.state === 'walk' ? dir * 0.06 : 0;
  ctx.rotate(lean);

  // Legs: a walk cycle, a tucked jump, or a planted stance. All y values are relative to
  // the feet now (0 at the floor, negative upward).
  const legSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 14 : 0;
  ctx.strokeStyle = '#2c1f16';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  if (f.state === 'jump') {
    ctx.beginPath();
    ctx.moveTo(-6, top + h - 78);
    ctx.lineTo(-16, -26);
    ctx.moveTo(6, top + h - 78);
    ctx.lineTo(18, -30);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-6, top + h - 78);
    ctx.lineTo(-8 + legSwing, -4);
    ctx.moveTo(6, top + h - 78);
    ctx.lineTo(10 - legSwing, -4);
    ctx.stroke();
  }

  // Torso: a gi top in the fighter's colour, with a belt.
  ctx.fillStyle = flash ? '#ffffff' : f.main;
  roundRect(ctx, -w / 2, top + 52, w, 82, 14);
  ctx.fill();
  ctx.fillStyle = flash ? '#ffffff' : f.dark;
  ctx.fillRect(-w / 2, top + 112, w, 12);

  // Arms: guard up by default; punch extends one arm, kick extends one leg.
  const guardY = top + 72;
  ctx.strokeStyle = flash ? '#ffffff' : f.main;
  ctx.lineWidth = 12;
  if (f.attack === 'punch') {
    const ext = Math.sin(Math.min(1, f.stateT / 0.09) * Math.PI * 0.5) * 46;
    ctx.beginPath();
    ctx.moveTo(dir * 14, guardY);
    ctx.lineTo(dir * (34 + ext), guardY - 4);
    ctx.stroke();
    ctx.fillStyle = flash ? '#ffffff' : f.light;
    ctx.beginPath();
    ctx.arc(dir * (40 + ext), guardY - 4, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.attack === 'kick') {
    const ext = Math.sin(Math.min(1, f.stateT / 0.16) * Math.PI * 0.5) * 58;
    ctx.strokeStyle = '#2c1f16';
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(dir * 8, top + h - 78);
    ctx.lineTo(dir * (52 + ext), top + h - 118);
    ctx.stroke();
    ctx.strokeStyle = flash ? '#ffffff' : f.main;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(-dir * 12, guardY);
    ctx.lineTo(-dir * 26, guardY + 6);
    ctx.stroke();
  } else if (f.state === 'block') {
    ctx.beginPath();
    ctx.moveTo(-dir * 6, guardY - 14);
    ctx.lineTo(dir * 26, guardY - 18);
    ctx.moveTo(-dir * 6, guardY + 8);
    ctx.lineTo(dir * 26, guardY + 4);
    ctx.stroke();
    ctx.fillStyle = 'rgba(207, 232, 255, 0.35)';
    roundRect(ctx, dir * 18, top + 40, 12, 66, 6);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-dir * 8, guardY);
    ctx.lineTo(dir * 18, guardY - 12);
    ctx.moveTo(dir * 8, guardY + 10);
    ctx.lineTo(dir * 22, guardY - 2);
    ctx.stroke();
  }

  // Head and hair: Ember's flame, Tide's wave.
  ctx.fillStyle = flash ? '#ffffff' : PALETTE.skin;
  ctx.beginPath();
  ctx.arc(0, top + 26, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = flash ? '#ffffff' : f.main;
  if (f.name === 'EMBER') {
    ctx.beginPath();
    ctx.moveTo(-22, top + 22);
    ctx.quadraticCurveTo(-26, top - 16, -8, top - 2);
    ctx.quadraticCurveTo(-2, top - 26, 8, top - 4);
    ctx.quadraticCurveTo(24, top - 12, 20, top + 20);
    ctx.quadraticCurveTo(0, top + 6, -22, top + 22);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-22, top + 24);
    ctx.quadraticCurveTo(-24, top - 6, 0, top - 2);
    ctx.quadraticCurveTo(24, top - 6, 22, top + 24);
    ctx.quadraticCurveTo(0, top + 10, -22, top + 24);
    ctx.fill();
    ctx.fillStyle = flash ? '#ffffff' : f.light;
    ctx.beginPath();
    ctx.arc(-8, top - 2, 6, 0, Math.PI * 2);
    ctx.arc(10, top - 4, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Eyes, looking the way the fighter faces.
  ctx.fillStyle = '#1d1420';
  ctx.beginPath();
  ctx.arc(dir * 7, top + 24, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, state) {
  const [a, b] = state.fighters;
  ctx.textBaseline = 'middle';

  function bar(x, y, w, fighter, flip) {
    ctx.fillStyle = PALETTE.hpBack;
    roundRect(ctx, x, y, w, 26, 8);
    ctx.fill();
    const ratio = fighter.hp / 100;
    const fillW = Math.max(0, (w - 6) * ratio);
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, ratio > 0.3 ? PALETTE.hpFull : PALETTE.hpLow);
    grad.addColorStop(1, ratio > 0.3 ? '#ff9d3c' : '#ff2e63');
    ctx.fillStyle = grad;
    if (flip) roundRect(ctx, x + w - 3 - fillW, y + 3, fillW, 20, 6);
    else roundRect(ctx, x + 3, y + 3, fillW, 20, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, 26, 8);
    ctx.stroke();
  }

  bar(60, 30, 470, a, false);
  bar(750, 30, 470, b, true);

  ctx.font = `800 30px ${FONT}`;
  ctx.fillStyle = a.main;
  ctx.textAlign = 'left';
  ctx.fillText(a.name, 60, 84);
  ctx.fillStyle = b.main;
  ctx.textAlign = 'right';
  ctx.fillText(b.name, 1220, 84);

  // Round pips under each name.
  for (let i = 0; i < ROUNDS_TO_WIN; i += 1) {
    ctx.fillStyle = i < a.wins ? PALETTE.banner : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(76 + i * 26, 108, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < b.wins ? PALETTE.banner : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(1204 - i * 26, 108, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // The timer in the middle.
  ctx.fillStyle = '#241a2e';
  ctx.beginPath();
  ctx.arc(640, 52, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.banner;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 30px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(state.timer)), 640, 54);

  ctx.font = `600 15px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.textAlign = 'center';
  ctx.fillText(`ROUND ${state.round}`, 640, 104);
}

function banner(ctx, text, sub, scale) {
  ctx.save();
  ctx.translate(FIELD.width / 2, 300);
  ctx.scale(scale, scale);
  ctx.font = `900 110px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(20, 8, 30, 0.85)';
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = PALETTE.banner;
  ctx.fillText(text, 0, 0);
  if (sub) {
    ctx.font = `700 30px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(sub, 0, 84);
  }
  ctx.restore();
}

function drawTitle(ctx, state) {
  const t = state.time;
  ctx.fillStyle = 'rgba(16, 8, 28, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 118px ${FONT}`;
  ctx.lineWidth = 16;
  ctx.strokeStyle = 'rgba(20, 8, 30, 0.9)';
  ctx.strokeText('EMBER CLASH', 640, 218);
  const grad = ctx.createLinearGradient(420, 160, 860, 280);
  grad.addColorStop(0, PALETTE.ember);
  grad.addColorStop(0.5, PALETTE.banner);
  grad.addColorStop(1, PALETTE.tide);
  ctx.fillStyle = grad;
  ctx.fillText('EMBER CLASH', 640, 218);
  ctx.font = `600 30px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('Flame meets wave. Two fighters, one rooftop, no mercy.', 640, 300);
  ctx.font = `600 24px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('P1 — A/D move · W jump · S block · F punch · G kick', 640, 420);
  ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ block · K punch · L kick', 640, 458);
  ctx.fillStyle = Math.floor(t * 2) % 2 === 0 ? PALETTE.banner : PALETTE.text;
  ctx.font = `800 30px ${FONT}`;
  ctx.fillText('Press ENTER or click to start', 640, 540);
}

function drawOver(ctx, state) {
  const winner = state.matchWinner;
  ctx.fillStyle = 'rgba(16, 8, 28, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  if (winner) {
    banner(ctx, `${winner.name} WINS!`, winner.title, 1);
    ctx.font = `700 28px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.fillText('Press R for a rematch', 640, 430);
  }
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = FIELD.width * dpr;
  canvas.height = FIELD.height * dpr;

  function resize() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
    canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
  }
  window.addEventListener('resize', resize);
  resize();

  return {
    draw(state, screen) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, FIELD.width, FIELD.height);
      const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
      const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
      ctx.save();
      ctx.translate(shakeX, shakeY);
      drawBackground(ctx, state.time);
      const order = [...state.fighters].sort((p, q) => p.y - q.y);
      for (const f of order) drawFighter(ctx, f, state.time);
      drawParticles(ctx, state.particles);
      ctx.restore();
      drawHud(ctx, state);

      if (screen === SCREEN_TITLE) drawTitle(ctx, state);
      else if (screen === SCREEN_OVER) drawOver(ctx, state);
      else if (screen === SCREEN_PAUSED) {
        ctx.fillStyle = 'rgba(16, 8, 28, 0.6)';
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
        banner(ctx, 'PAUSED', 'Press P to keep fighting', 0.8);
      } else if (state.phase === 'intro' && state.matchWinner === null) {
        const scale = state.phaseT < 0.25 ? 0.7 + (state.phaseT / 0.25) * 0.3 : 1;
        banner(ctx, `ROUND ${state.round}`, state.phaseT > 0.55 ? 'FIGHT!' : '', scale);
      } else if (state.phase === 'roundEnd' && state.matchWinner === null) {
        banner(ctx, state.roundWinner ? 'K.O.!' : 'TIME UP', state.roundWinner ? `${state.roundWinner.name} takes the round` : 'Even — the round is replayed', 1);
      } else if (state.phase === 'matchEnd') {
        banner(ctx, 'K.O.!', state.matchWinner ? `${state.matchWinner.name} takes the match` : '', 1);
      }
    },
  };
}
