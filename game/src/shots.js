// The screenshot scenes behind ?shot=start|play|clash|end. Each one plays the real rules
// forward from a fresh world, steered by a short script of inputs that watches the gap
// between the fighters, so the frame is what a real fight looks like and the same seed
// always gives the same frame. A scene stops the moment its picture is at its best —
// a hit landing, both fists meeting, or the K.O. — instead of at a fixed time.

import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const BLANK = { left: false, right: false, jump: false, block: false, punch: false, kick: false };

function gap(state) {
  return Math.abs(state.fighters[0].x - state.fighters[1].x);
}

function walkToward(state, fighter) {
  const [a, b] = state.fighters;
  const me = fighter === 0 ? a : b;
  const foe = fighter === 0 ? b : a;
  const input = { ...BLANK };
  if (foe.x > me.x) input.right = true;
  else input.left = true;
  return input;
}

/** Step the world with the script until `stop` says the picture is ready, or time runs out. */
function runSteps(world, maxSeconds, script, stop) {
  world.beginFight();
  const steps = Math.floor(maxSeconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const t = i * STEP;
    const { p1, p2 } = script(t, world.state);
    world.step(STEP, p1, p2);
    if (stop && stop(world.state)) break;
  }
}

/** A lively exchange: close in, trade punches and kicks, freeze on a hit landing. */
function playScript(t, state) {
  const g = gap(state);
  const p1 = { ...BLANK };
  const p2 = { ...BLANK };
  if (g > 120) {
    return { p1: walkToward(state, 0), p2: walkToward(state, 1) };
  }
  const cycle = t % 1.8;
  if (cycle < 0.5) p1.kick = true;
  else if (cycle < 0.8) p2.punch = true;
  else if (cycle < 1.1) p1.punch = true;
  else if (cycle < 1.3) p2.block = true;
  else if (cycle < 1.5) p2.kick = true;
  else p1.right = true;
  return { p1, p2 };
}

function playStop(state) {
  const [a, b] = state.fighters;
  // Freeze on a kick landing: the long leg, the recoil, the sparks.
  const kicking = a.attack === 'kick' || b.attack === 'kick';
  const hitLanded = (a.state === 'hit' || b.state === 'hit') && state.particles.length > 6;
  return state.time > 2 && kicking && hitLanded;
}

/** Both fighters swing at once, point blank: the clash frame is the impact itself. */
function clashScript(t, state) {
  const g = gap(state);
  if (g > 95) {
    return { p1: walkToward(state, 0), p2: walkToward(state, 1) };
  }
  const p1 = { ...BLANK, punch: true };
  const p2 = { ...BLANK, punch: true };
  return { p1, p2 };
}

function clashStop(state) {
  const [a, b] = state.fighters;
  // One fist has landed while the other is still swinging: the impact frame.
  const swinging = a.attack === 'punch' || b.attack === 'punch';
  const reeling = a.state === 'hit' || b.state === 'hit';
  return state.time > 1 && swinging && reeling && state.particles.length > 6;
}

/** Ember presses the attack until Tide falls: the end frame is the K.O. banner. */
function endScript(t, state) {
  const g = gap(state);
  if (g > 115) {
    return { p1: walkToward(state, 0), p2: { ...BLANK } };
  }
  const p1 = { ...BLANK };
  const cycle = t % 1.0;
  if (cycle < 0.5) p1.kick = true;
  else p1.punch = true;
  return { p1, p2: { ...BLANK } };
}

function endStop(state) {
  // A beat after the K.O. so the hit flash has faded and the fallen fighter shows blue.
  return (state.phase === 'roundEnd' || state.phase === 'matchEnd') && state.phaseT > 0.4;
}

/** Set `world` to the named scene and return the screen to draw over it. */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    runSteps(world, 12, playScript, playStop);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'clash') {
    runSteps(world, 8, clashScript, clashStop);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    runSteps(world, 25, endScript, endStop);
    // The K.O. banner is drawn by the play screen over the round-end phase.
    return { screen: SCREEN_PLAY };
  }
  // start: a couple of idle seconds on the title screen.
  runSteps(world, 0, () => ({ p1: { ...BLANK }, p2: { ...BLANK } }), null);
  return { screen: SCREEN_TITLE };
}
