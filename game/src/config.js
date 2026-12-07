// Starlight Strikers — every tuning number in one place.
// The pitch is a fixed 1280x720 logical field; the renderer scales it to the
// window, so no rule below depends on the display size.

export const FIELD = {
  width: 1280,
  height: 720,
  marginX: 70,
  marginY: 64,
  goalWidth: 150,
  goalDepth: 26,
};

export const STEP = 1 / 60;

export const MATCH = {
  seconds: 120,
  countdown: 3,
  celebrate: 2.6,
  winMargin: 0,
};

export const BALL = {
  radius: 11,
  friction: 0.42,
  maxSpeed: 980,
  dribbleOffset: 20,
};

export const PLAYER = {
  radius: 17,
  speed: 252,
  sprintSpeed: 332,
  cpuSpeed: 238,
  keeperSpeed: 300,
  tackleRange: 30,
  tackleCooldown: 0.7,
};

export const KICK = {
  passSpeed: 520,
  shootSpeed: 860,
  cpuPassSpeed: 460,
  cpuShootSpeed: 720,
  cooldown: 0.28,
};

export const TEAM_HOME = [
  { role: 'GK', x: 0.06, y: 0.50 },
  { role: 'DF', x: 0.24, y: 0.28 },
  { role: 'DF', x: 0.24, y: 0.72 },
  { role: 'MF', x: 0.42, y: 0.50 },
  { role: 'FW', x: 0.58, y: 0.38 },
];

export const PALETTE = {
  night: '#0d1b2e',
  pitchA: '#2e9e5b',
  pitchB: '#279151',
  line: 'rgba(255,255,255,0.88)',
  home: '#8b5cf6',
  homeDark: '#6d28d9',
  away: '#14b8a6',
  awayDark: '#0f766e',
  ball: '#ffffff',
  text: '#f4f7fb',
  muted: '#aebdd1',
  accent: '#ffd94d',
  panel: 'rgba(10,22,38,0.82)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'starlight-strikers.best';
