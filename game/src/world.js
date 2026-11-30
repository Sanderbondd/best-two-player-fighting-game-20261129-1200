// The fight itself: two fighters, their states, the round clock, particles and shake.
// A fighter is a plain object; every step is pure simulation (no drawing, no sound here),
// so a scripted input sequence replays exactly and a screenshot scene stages identically.

import { ATTACKS, FIELD, FIGHTER, ROUNDS_TO_WIN, ROUND_TIME, STEP } from './config.js';

export const EVENT_HIT = 1;
export const EVENT_BLOCK = 2;
export const EVENT_KO = 4;
export const EVENT_ROUND = 8;
export const EVENT_MATCH = 16;

const PHASE_INTRO = 'intro';
const PHASE_FIGHT = 'fight';
const PHASE_ROUND_END = 'roundEnd';
const PHASE_MATCH_END = 'matchEnd';

/** A fresh fighter: x is the centre of the feet, y the feet on the floor. */
function makeFighter(def, x, facing) {
  return {
    name: def.name,
    title: def.title,
    main: def.main,
    dark: def.dark,
    light: def.light,
    x,
    y: FIELD.groundY,
    vx: 0,
    vy: 0,
    facing,
    hp: 100,
    wins: 0,
    state: 'idle',
    stateT: 0,
    hitstun: 0.25,
    attack: null,
    attackHit: false,
    blocking: false,
    onGround: true,
    flash: 0,
    walkPhase: 0,
  };
}

export function createWorld(random) {
  const state = {
    fighters: [
      makeFighter({ name: 'EMBER', title: 'Flame of the Rooftop', main: '#ff5a2a', dark: '#c22e12', light: '#ffb347' }, 420, 1),
      makeFighter({ name: 'TIDE', title: 'Wave of the Deep', main: '#2ab7ff', dark: '#0b5fa8', light: '#7fe3ff' }, 860, -1),
    ],
    phase: PHASE_INTRO,
    phaseT: 0,
    timer: ROUND_TIME,
    round: 1,
    roundWinner: null,
    matchWinner: null,
    particles: [],
    shake: 0,
    time: 0,
  };

  function spawnSparks(x, y, color, n, speed) {
    for (let i = 0; i < n; i += 1) {
      const angle = random.range(0, Math.PI * 2);
      const v = random.range(speed * 0.4, speed);
      state.particles.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - 60,
        life: random.range(0.25, 0.5),
        maxLife: 0.5,
        size: random.range(3, 7),
        color,
      });
    }
  }

  function spawnDust(x, y, n) {
    for (let i = 0; i < n; i += 1) {
      state.particles.push({
        x: x + random.range(-14, 14), y: y - random.range(0, 6),
        vx: random.range(-40, 40), vy: random.range(-70, -10),
        life: random.range(0.3, 0.55), maxLife: 0.55,
        size: random.range(4, 9), color: '#b9a58c',
      });
    }
  }

  function startRound() {
    for (const f of state.fighters) {
      f.hp = 100;
      f.state = 'idle';
      f.stateT = 0;
      f.attack = null;
      f.vx = 0;
      f.vy = 0;
      f.y = FIELD.groundY;
      f.onGround = true;
      f.flash = 0;
    }
    state.fighters[0].x = 420;
    state.fighters[1].x = 860;
    state.fighters[0].facing = 1;
    state.fighters[1].facing = -1;
    state.timer = ROUND_TIME;
    state.phase = PHASE_INTRO;
    state.phaseT = 0;
    state.roundWinner = null;
  }

  function endRound(winner, byKo) {
    state.roundWinner = winner;
    if (winner) winner.wins += 1;
    state.phase = PHASE_ROUND_END;
    state.phaseT = 0;
    if (winner && winner.wins >= ROUNDS_TO_WIN) {
      state.matchWinner = winner;
      state.phase = PHASE_MATCH_END;
    }
    return byKo ? EVENT_KO : EVENT_ROUND;
  }

  /** Apply one attack's hit: damage, knockback, stun, sparks and shake. Returns an event. */
  function landHit(attacker, defender, attack) {
    const blocked = defender.blocking && defender.onGround && defender.state !== 'hit';
    const damage = blocked ? attack.chip : attack.damage;
    defender.hp = Math.max(0, defender.hp - damage);
    const dir = attacker.facing;
    if (blocked) {
      defender.vx = dir * 60;
      defender.state = 'block';
      defender.stateT = 0;
      spawnSparks(defender.x + dir * 40, defender.y - 130, '#cfe8ff', 6, 220);
      return EVENT_BLOCK;
    }
    defender.vx = dir * attack.knockback;
    defender.vy = -60;
    defender.state = 'hit';
    defender.stateT = 0;
    defender.hitstun = attack.hitstun;
    defender.flash = 0.18;
    defender.attack = null;
    spawnSparks(defender.x + dir * 30, defender.y - 125, attacker.light, 14, 380);
    spawnSparks(defender.x, defender.y - 110, '#ffffff', 6, 260);
    state.shake = Math.max(state.shake, attack.damage >= 10 ? 7 : 3.5);
    if (defender.hp <= 0) {
      defender.state = 'ko';
      defender.stateT = 0;
      return EVENT_HIT | EVENT_KO;
    }
    return EVENT_HIT;
  }

  function stepFighter(f, foe, input, dt) {
    f.stateT += dt;
    const attack = f.attack ? ATTACKS[f.attack] : null;

    // An attack runs its course; its active window is the only time it can land.
    if (f.attack) {
      if (!f.attackHit && f.stateT >= attack.activeStart && f.stateT <= attack.activeEnd) {
        const reach = f.x + f.facing * attack.range;
        // The defender's front edge: the side facing the attacker.
        const foeFront = foe.x + foe.facing * (FIGHTER.width / 2);
        const inRange = f.facing === 1 ? reach >= foeFront && f.x < foe.x : reach <= foeFront && f.x > foe.x;
        const overlap = Math.abs(f.y - foe.y) < 150;
        if (inRange && overlap && foe.state !== 'ko') {
          f.attackHit = true;
          return landHit(f, foe, attack);
        }
      }
      if (f.stateT >= attack.duration) {
        f.attack = null;
        f.state = 'idle';
        f.stateT = 0;
      }
      f.vx = 0;
      return 0;
    }

    if (f.state === 'hit') {
      if (f.stateT >= (f.hitstun ?? 0.25)) {
        f.state = 'idle';
        f.stateT = 0;
      }
      return 0;
    }
    if (f.state === 'ko' || f.state === 'block') {
      if (f.state === 'block' && !input.block) {
        f.state = 'idle';
        f.stateT = 0;
      }
      f.vx = 0;
      return 0;
    }

    // Movement and jumping.
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (dir !== 0) {
      f.facing = dir;
      f.vx = dir * FIGHTER.walkSpeed;
      f.state = 'walk';
      f.walkPhase += dt * 10;
    } else {
      f.vx = 0;
      if (f.state === 'walk') {
        f.state = 'idle';
        f.stateT = 0;
      }
    }
    if (input.jump && f.onGround) {
      f.vy = FIGHTER.jumpVel;
      f.onGround = false;
      f.state = 'jump';
      spawnDust(f.x, f.y, 5);
      return 0;
    }
    if (input.block && f.onGround) {
      f.state = 'block';
      f.stateT = 0;
      f.blocking = true;
      f.vx = 0;
      return 0;
    }
    f.blocking = false;

    // Starting an attack.
    if (input.punch && f.onGround) {
      f.attack = 'punch';
      f.attackHit = false;
      f.state = 'punch';
      f.stateT = 0;
      return 0;
    }
    if (input.kick && f.onGround) {
      f.attack = 'kick';
      f.attackHit = false;
      f.state = 'kick';
      f.stateT = 0;
      return 0;
    }
    return 0;
  }

  /** Particles drift and fade; shared by the fight step and the title-screen idle. */
  function updateParticles(dt) {
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 500 * dt;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
  }

  function step(dt, input1, input2) {
    let events = 0;
    state.time += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 30);
    // Hit flash fades in every phase, so a fallen fighter shows their own colours.
    for (const f of state.fighters) if (f.flash > 0) f.flash -= dt;

    // Particles always drift and fade, whatever the phase.
    updateParticles(dt);

    if (state.phase === PHASE_INTRO) {
      state.phaseT += dt;
      if (state.phaseT >= 1.1) {
        state.phase = PHASE_FIGHT;
        state.phaseT = 0;
      }
      return 0;
    }
    if (state.phase === PHASE_ROUND_END) {
      state.phaseT += dt;
      if (state.phaseT >= 2.2) {
        state.round += 1;
        startRound();
      }
      return 0;
    }
    if (state.phase === PHASE_MATCH_END) return 0;

    // PHASE_FIGHT
    state.timer -= dt;
    const [a, b] = state.fighters;
    events |= stepFighter(a, b, input1, dt);
    events |= stepFighter(b, a, input2, dt);

    // Gravity and the floor.
    for (const f of state.fighters) {
      if (!f.onGround || f.vy !== 0) {
        f.vy += FIGHTER.gravity * dt;
        f.y += f.vy * dt;
        if (f.y >= FIELD.groundY) {
          if (!f.onGround && f.vy > 300) spawnDust(f.x, FIELD.groundY, 6);
          f.y = FIELD.groundY;
          f.vy = 0;
          f.onGround = true;
          if (f.state === 'jump') {
            f.state = 'idle';
            f.stateT = 0;
          }
        }
      }
      f.x += f.vx * dt;
      f.x = Math.max(60, Math.min(FIELD.width - 60, f.x));
      // Knockback slides and settles; a walking fighter keeps full speed instead.
      if (f.state !== 'walk') f.vx *= Math.max(0, 1 - 9 * dt);
    }

    // The fighters cannot pass through each other.
    const gap = Math.abs(a.x - b.x);
    const minGap = FIGHTER.width * 0.85;
    if (gap < minGap && Math.abs(a.y - b.y) < 160) {
      const push = (minGap - gap) / 2;
      const dir = a.x < b.x ? -1 : 1;
      a.x = Math.max(60, a.x + dir * push);
      b.x = Math.min(FIELD.width - 60, b.x - dir * push);
    }

    // Face each other when free.
    for (const f of state.fighters) {
      const foe = f === a ? b : a;
      if (!f.attack && f.state !== 'hit' && f.state !== 'ko' && f.onGround) {
        f.facing = foe.x >= f.x ? 1 : -1;
      }
    }

    if (a.hp <= 0 || b.hp <= 0) {
      events |= endRound(a.hp > 0 ? a : b.hp > 0 ? b : null, true);
    } else if (state.timer <= 0) {
      state.timer = 0;
      events |= endRound(a.hp === b.hp ? null : a.hp > b.hp ? a : b, false);
    }
    return events;
  }

  return {
    state,
    /** The title screen's idle drift: time and particles move, the fight does not. */
    idle(dt) {
      state.time += dt;
      updateParticles(dt);
    },
    /** Skip the intro banner: the fight starts at once (used by staged screenshots). */
    beginFight() {
      state.phase = PHASE_FIGHT;
      state.phaseT = 0;
    },
    reset() {
      state.fighters[0].wins = 0;
      state.fighters[1].wins = 0;
      state.round = 1;
      state.matchWinner = null;
      state.particles = [];
      state.shake = 0;
      state.time = 0;
      startRound();
    },
    step,
  };
}
