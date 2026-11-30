// Ember Clash: every tuning number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends on
// the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 640 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds in a round, and round wins needed to take the match. */
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;

export const FIGHTER = {
  width: 64,
  height: 190,
  walkSpeed: 275,
  jumpVel: -840,
  gravity: 2300,
};

/**
 * An attack: how long it lasts, when during it the hit lands, how far it reaches, what it
 * does on a clean hit and on a block (chip damage, no stun).
 */
export const ATTACKS = {
  punch: { duration: 0.26, activeStart: 0.07, activeEnd: 0.17, range: 102, damage: 6, knockback: 150, hitstun: 0.22, chip: 1 },
  kick: { duration: 0.44, activeStart: 0.14, activeEnd: 0.3, range: 138, damage: 11, knockback: 340, hitstun: 0.34, chip: 2 },
};

export const PALETTE = {
  skyTop: '#1a1033',
  skyMid: '#3b1d4e',
  skyLow: '#7a2e3f',
  moon: '#ffe9b8',
  moonGlow: 'rgba(255, 233, 184, 0.25)',
  far: '#241533',
  near: '#160d24',
  floor: '#3a2a1e',
  floorLine: '#2a1d14',
  floorEdge: '#6b4a2f',
  lantern: '#ff9d3c',
  lanternGlow: 'rgba(255, 157, 60, 0.28)',
  ember: '#ff5a2a',
  emberDark: '#c22e12',
  emberLight: '#ffb347',
  tide: '#2ab7ff',
  tideDark: '#0b5fa8',
  tideLight: '#7fe3ff',
  skin: '#f2c79b',
  skinShade: '#d9a06f',
  hpFull: '#ffd23e',
  hpLow: '#ff4d3d',
  hpBack: '#241a2e',
  text: '#fff6e8',
  muted: '#c9b8d9',
  banner: '#ffcf3d',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
