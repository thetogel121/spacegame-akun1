// Starfarer Chart: every tunable number for the survey game, in one place.
// The canvas is one fixed star map; the right-hand panel is the ship's console.
export const FIELD = { width: 1280, height: 720, panelX: 920, mapWidth: 920 };

export const STEP = 1 / 60;

export const SHIP = {
  radius: 13,
  turnRate: 3.4,
  thrustAccel: 150,
  brakeAccel: 190,
  drag: 0.1,
  maxSpeed: 280,
  startX: 460,
  startY: 360,
};

export const FUEL = {
  max: 100,
  thrustPerSecond: 6,
  brakePerSecond: 2,
  scanCost: 4,
  refillPerSecond: 30,
  lowWarning: 25,
};

export const CLOCK = { missionSeconds: 240, warnSeconds: 30 };

export const SCAN = {
  radius: 260,
  revealRadius: 300,
  cooldownSeconds: 3,
  ringSeconds: 0.9,
  surveyRange: 78,
  surveySpeed: 0.38,
  calmSpeed: 62,
  depotRange: 64,
  depotCalmSpeed: 55,
};

export const SCORE = { perCharted: 10, perSample: 5 };

export const WORLD = {
  systemCount: 10,
  hiddenCount: 4,
  depotCount: 2,
  starCount: 230,
  nebulaCount: 6,
  minSystemGap: 150,
};

export const PALETTE = {
  space: '#070b18',
  spaceEdge: '#0b1226',
  panel: '#0d1526',
  panelLine: '#33415e',
  ink: '#eaf1ff',
  dim: '#93a5c8',
  faint: '#5c6d92',
  gold: '#ffcf5c',
  cyan: '#5ce8ff',
  thrust: '#ff9a3d',
  danger: '#ff5d5d',
  ok: '#7de89a',
  ring: '#8fb8ff',
  anomaly: '#e08cff',
};

export const FONT = {
  head: '"Trebuchet MS", "Segoe UI", system-ui, sans-serif',
  body: 'system-ui, -apple-system, "Segoe UI", sans-serif',
  mono: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
};

export const KEYS = {
  thrust: ['ArrowUp', 'KeyW'],
  brake: ['ArrowDown', 'KeyS'],
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  scan: ['Space', 'KeyE'],
  pause: ['KeyP', 'Escape'],
  restart: ['KeyR'],
  confirm: ['Enter', 'Space'],
};
