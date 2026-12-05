/**
 * HALO DRIFT — every tunable number lives here.
 * Values described as { easy, hard, limit } are interpolated with the
 * difficulty level L (see `level()`): L=0 → easy, L=1 → hard, L>1 keeps
 * extrapolating but never goes past `limit`.
 */

export const GAME_WIDTH = 720;
export const GAME_HEIGHT = 1280;

export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

export const COLORS = {
  bgTop: 0x0b1030,
  bgBottom: 0x1c0f3a,
  player: 0x3ef2ff,
  hazard: 0xff3d7f,
  orb: 0xffd23f,
  core: 0x8a5cff,
  white: 0xf4f6ff,
  dim: 0x4a5488,
} as const;

export const CSS = {
  player: '#3ef2ff',
  hazard: '#ff3d7f',
  orb: '#ffd23f',
  core: '#8a5cff',
  white: '#f4f6ff',
  dim: '#8a93c4',
} as const;

/** Geometry of the play field (game pixels). */
export const ARENA = {
  cx: GAME_WIDTH / 2,
  cy: 690,
  coreR: 56,
  innerR: 172, // player radius when released
  outerR: 300, // player radius when holding
  midR: 236,
  /** Radial extent of arcs on the inner / outer lane. The middle (≈236) is covered by both. */
  innerArc: [138, 228] as const,
  outerArc: [244, 334] as const,
  novaRingR: 84,
} as const;

export const PLAYER = {
  radius: 18,
  /** Collision uses a smaller circle than the drawn one — forgiving hits. */
  hitboxScale: 0.72,
  angularSpeed: { easy: 1.75, hard: 2.9, limit: 3.3 }, // rad/s
  /** Radial easing: exponential approach + a minimum speed so it never crawls. */
  radialK: 13,
  radialMinSpeed: 420, // px/s
  trailLength: 16,
} as const;

export const DIFFICULTY = {
  graceTime: 6, // seconds at level 0
  rampTime: 60, // seconds from 0 → 1
  /** After reaching 1, level keeps growing by this much per minute… */
  overdrivePerMinute: 0.3,
  /** …up to this cap. */
  maxLevel: 1.35,
} as const;

export const ARCS = {
  firstSpawn: 1.3,
  /** The first N arcs always go to the lane the player is NOT on (teaches "red = avoid" safely). */
  safeIntroArcs: 1,
  interval: { easy: 1.9, hard: 0.95, limit: 0.78 },
  /** Seconds between the arc appearing and the player reaching its edge. */
  reactTime: { easy: 1.45, hard: 0.95, limit: 0.85 },
  telegraph: 0.55, // seconds of blinking outline (not solid yet)
  halfWidthMin: { easy: 0.24, hard: 0.34, limit: 0.38 },
  halfWidthMax: { easy: 0.34, hard: 0.5, limit: 0.54 },
  life: { easy: 4.4, hard: 3.3, limit: 3.0 },
  fadeTime: 0.35,
  /** Probability that a new arc lands on the lane the player is currently on (forcing a switch). */
  switchChance: 0.65,
  /** Fairness: min time between opposite-lane arcs as the player sees them. */
  minGapTime: 0.3,
  minGapExtra: 0.2, // rad, covers player size
  /** Arcs start rotating against the player after this level. */
  driftStartLevel: 0.35,
  driftMax: 0.45, // rad/s
} as const;

export const SHARDS = {
  startTime: 11,
  interval: { easy: 3.0, hard: 1.2, limit: 0.9 },
  speed: { easy: 210, hard: 350, limit: 400 },
  telegraph: { easy: 0.9, hard: 0.6, limit: 0.55 },
  spawnRadius: 780,
  radius: 13,
  doubleStartTime: 40,
  doubleChance: 0.35,
  /** Shard path must stay this far (rad) from any solid arc while crossing the band. */
  arcClearance: 0.28,
} as const;

export const ORBS = {
  firstSpawn: 0.6,
  interval: 1.25,
  max: 3,
  lifetime: 7,
  radius: 15,
  aheadMin: 1.0, // rad ahead of player
  aheadMax: 2.8,
  /** Weights for [inner, mid, outer]. Mid orbs can only be grabbed mid-transition. */
  laneWeights: [0.4, 0.2, 0.4] as const,
} as const;

export const SCORE = {
  perSecond: 1,
  orb: 10,
  graze: 5,
  novaPerHazard: 5,
  comboWindow: 2.6,
  comboStep: 3, // orbs per +1 multiplier
  maxMult: 5,
  novaOrbs: 8,
  grazeDist: 24, // px gap that still counts as a near miss
} as const;

export const FEEL = {
  hitStopHit: 0.11,
  hitStopNova: 0.06,
  deathSlowmo: 0.22,
  deathDelay: 1.15, // real seconds before Game Over
  novaCooldown: 0.9, // no hazard spawns right after a nova
  fadeMs: 280,
} as const;

export const STORAGE_KEYS = {
  best: 'halodrift.best',
  muted: 'halodrift.muted',
  lang: 'halodrift.lang',
} as const;

// ---------------------------------------------------------------------------

export type Ramp = { readonly easy: number; readonly hard: number; readonly limit?: number };

/** Difficulty level for a given run time (seconds). */
export function level(t: number): number {
  const { graceTime, rampTime, overdrivePerMinute, maxLevel } = DIFFICULTY;
  if (t <= graceTime) return 0;
  const p = (t - graceTime) / rampTime;
  if (p <= 1) {
    // Gentle start, steady middle (smooth ease-in for the first third)
    return p < 0.3 ? (p * p) / 0.6 : p - 0.15 + 0.15 * Math.min(1, (p - 0.3) / 0.7);
  }
  return Math.min(maxLevel, 1 + ((p - 1) * rampTime * overdrivePerMinute) / 60);
}

/** Interpolate a ramp for level L, clamped by its limit. */
export function ramp(r: Ramp, L: number): number {
  const v = r.easy + (r.hard - r.easy) * L;
  if (r.limit === undefined) return v;
  return r.hard >= r.easy ? Math.min(v, r.limit) : Math.max(v, r.limit);
}
