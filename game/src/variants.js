// The variant table: one parametric engine, twenty config-driven games. Every
// preset changes something real — the map seed, the mechanic tuning, the
// palette, the console layout, or the cover staging — never just a name.
// 2D presets are V1..V10, pseudo-3D presets are W1..W10.
import { CLOCK, FUEL, SCAN, SHIP, WORLD } from './config.js';

const PALETTE_EMBER = {
  space: '#070b18', spaceEdge: '#0b1226', panel: '#0d1526', panelLine: '#33415e',
  ink: '#eaf1ff', dim: '#93a5c8', faint: '#5c6d92', gold: '#ffcf5c', cyan: '#5ce8ff',
  thrust: '#ff9a3d', danger: '#ff5d5d', ok: '#7de89a', ring: '#8fb8ff', anomaly: '#e08cff',
};
const PALETTE_ICE = {
  space: '#060d1a', spaceEdge: '#0a1626', panel: '#0b1826', panelLine: '#2e4a66',
  ink: '#eef7ff', dim: '#9db8d4', faint: '#5f7d9c', gold: '#ffd97a', cyan: '#7df3ff',
  thrust: '#6fd3ff', danger: '#ff6b6b', ok: '#8ff0b3', ring: '#a8d4ff', anomaly: '#c99aff',
};
const PALETTE_VIOLET = {
  space: '#0d0718', spaceEdge: '#150b26', panel: '#150e26', panelLine: '#463a66',
  ink: '#f2ecff', dim: '#a89cc8', faint: '#6d5f92', gold: '#ffcf5c', cyan: '#8fe3ff',
  thrust: '#ff8a5c', danger: '#ff5d7a', ok: '#8fe8a8', ring: '#c4a8ff', anomaly: '#ff9ae2',
};
const PALETTE_VERDANT = {
  space: '#07120d', spaceEdge: '#0b1e14', panel: '#0d2016', panelLine: '#33533f',
  ink: '#ecf7ee', dim: '#9dbfa8', faint: '#5f8a6d', gold: '#ffd76e', cyan: '#7de8c3',
  thrust: '#ffb03d', danger: '#ff6b5d', ok: '#a8f09a', ring: '#9ad4b0', anomaly: '#e0aaff',
};
const PALETTE_GOLD = {
  space: '#120d06', spaceEdge: '#1e160a', panel: '#1c1508', panelLine: '#574a2a',
  ink: '#fff6e0', dim: '#c8b48a', faint: '#8a7a52', gold: '#ffe27a', cyan: '#8fe8ff',
  thrust: '#ff9a3d', danger: '#ff6b5d', ok: '#9ae8a0', ring: '#ffd9a0', anomaly: '#ff9ae2',
};

function baseTune() {
  return {
    fuelMax: FUEL.max,
    thrustCost: FUEL.thrustPerSecond,
    brakeCost: FUEL.brakePerSecond,
    scanCost: FUEL.scanCost,
    refillRate: FUEL.refillPerSecond,
    lowWarning: FUEL.lowWarning,
    clockSeconds: CLOCK.missionSeconds,
    warnSeconds: CLOCK.warnSeconds,
    scanRadius: SCAN.radius,
    revealRadius: SCAN.revealRadius,
    scanCooldown: SCAN.cooldownSeconds,
    ringSeconds: SCAN.ringSeconds,
    surveyRange: SCAN.surveyRange,
    surveySpeed: SCAN.surveySpeed,
    calmSpeed: SCAN.calmSpeed,
    depotRange: SCAN.depotRange,
    depotCalmSpeed: SCAN.depotCalmSpeed,
    thrustAccel: SHIP.thrustAccel,
    turnRate: SHIP.turnRate,
    drag: SHIP.drag,
    maxSpeed: SHIP.maxSpeed,
    shipRadius: SHIP.radius,
    emergencyRate: 2.5,
    emergencyCap: 10,
    systemCount: WORLD.systemCount,
    hiddenCount: WORLD.hiddenCount,
    starCount: WORLD.starCount,
    nebulaCount: WORLD.nebulaCount,
  };
}

function tuneWith(overrides) {
  return { ...baseTune(), ...overrides };
}

export const PRESETS_2D = [
  {
    id: 'V1', label: 'Balanced Ember', seed: 7,
    tune: tuneWith({}),
    palette: PALETTE_EMBER, panelSide: 'right', panelWidth: 360, logLines: 6,
    showShipStats: true, staging: { chartedGoal: 2, scanHoldFrames: 12, sweep: 'center' },
  },
  {
    id: 'V2', label: 'Ice Survey', seed: 21,
    tune: tuneWith({ scanRadius: 320, revealRadius: 420, scanCooldown: 1.5, scanCost: 3 }),
    palette: PALETTE_ICE, panelSide: 'right', panelWidth: 360, logLines: 6,
    showShipStats: true, staging: { chartedGoal: 2, scanHoldFrames: 12, sweep: 'center' },
  },
  {
    id: 'V3', label: 'Long Haul', seed: 42,
    tune: tuneWith({ clockSeconds: 360, fuelMax: 80 }),
    palette: PALETTE_EMBER, panelSide: 'left', panelWidth: 340, logLines: 8,
    showShipStats: true, staging: { chartedGoal: 3, scanHoldFrames: 10, sweep: 'corners' },
  },
  {
    id: 'V4', label: 'Fuel Knife-Edge', seed: 11,
    tune: tuneWith({ fuelMax: 70, thrustCost: 8, clockSeconds: 240, refillRate: 26 }),
    palette: PALETTE_GOLD, panelSide: 'right', panelWidth: 360, logLines: 4,
    showShipStats: true, staging: { chartedGoal: 2, scanHoldFrames: 14, sweep: 'center' },
  },
  {
    id: 'V5', label: 'Violet Deep', seed: 99,
    tune: tuneWith({ scanRadius: 320, revealRadius: 400, scanCooldown: 2, surveySpeed: 0.5, surveyRange: 88 }),
    palette: PALETTE_VIOLET, panelSide: 'left', panelWidth: 360, logLines: 6,
    showShipStats: true, staging: { chartedGoal: 2, scanHoldFrames: 12, sweep: 'corners' },
  },
  {
    id: 'V6', label: 'Cartographer', seed: 5,
    tune: tuneWith({ surveyRange: 88, calmSpeed: 72 }),
    palette: PALETTE_VERDANT, panelSide: 'right', panelWidth: 380, logLines: 8,
    showShipStats: true, staging: { chartedGoal: 3, scanHoldFrames: 12, sweep: 'center' },
  },
  {
    id: 'V7', label: 'Sprint', seed: 33,
    tune: tuneWith({ clockSeconds: 150, thrustAccel: 195, maxSpeed: 330, surveySpeed: 0.5 }),
    palette: PALETTE_ICE, panelSide: 'right', panelWidth: 340, logLines: 4,
    showShipStats: false, staging: { chartedGoal: 2, scanHoldFrames: 8, sweep: 'center' },
  },
  {
    id: 'V8', label: 'Deep Field', seed: 77,
    tune: tuneWith({ systemCount: 12, hiddenCount: 5, clockSeconds: 300 }),
    palette: PALETTE_ICE, panelSide: 'right', panelWidth: 360, logLines: 6,
    showShipStats: true, staging: { chartedGoal: 3, scanHoldFrames: 12, sweep: 'corners' },
  },
  {
    id: 'V9', label: 'Minimal Console', seed: 13,
    tune: tuneWith({ scanRadius: 210, revealRadius: 230, scanCooldown: 5, surveySpeed: 0.3 }),
    palette: PALETTE_EMBER, panelSide: 'right', panelWidth: 300, logLines: 3,
    showShipStats: false, staging: { chartedGoal: 2, scanHoldFrames: 12, sweep: 'center' },
  },
  {
    id: 'V10', label: 'Grand Tour', seed: 64,
    tune: tuneWith({ clockSeconds: 360, fuelMax: 120, systemCount: 12, hiddenCount: 4, thrustAccel: 165 }),
    palette: PALETTE_GOLD, panelSide: 'left', panelWidth: 380, logLines: 8,
    showShipStats: true, staging: { chartedGoal: 3, scanHoldFrames: 14, sweep: 'corners' },
  },
];

export const PRESETS_3D = [
  {
    id: 'W1', label: 'Depth Baseline', seed: 8,
    tune: tuneWith({}),
    palette: PALETTE_ICE, panelSide: 'right', panelWidth: 360, logLines: 6,
    showShipStats: true, staging: { chartedGoal: 2, scanHoldFrames: 12, sweep: 'center' },
  },
  {
    id: 'W2', label: 'Violet Parallax', seed: 23,
    tune: tuneWith({ scanRadius: 320, revealRadius: 400, scanCooldown: 2 }),
    palette: PALETTE_VIOLET, panelSide: 'right', panelWidth: 360, logLines: 6,
    showShipStats: true, staging: { chartedGoal: 2, scanHoldFrames: 12, sweep: 'corners' },
  },
  {
    id: 'W3', label: 'Long Haul Depth', seed: 45,
    tune: tuneWith({ clockSeconds: 360, fuelMax: 85 }),
    palette: PALETTE_EMBER, panelSide: 'left', panelWidth: 340, logLines: 8,
    showShipStats: true, staging: { chartedGoal: 3, scanHoldFrames: 10, sweep: 'corners' },
  },
  {
    id: 'W4', label: 'Ember Drift', seed: 17,
    tune: tuneWith({ drag: 0.03, thrustAccel: 170, maxSpeed: 310 }),
    palette: PALETTE_EMBER, panelSide: 'right', panelWidth: 360, logLines: 6,
    showShipStats: true, staging: { chartedGoal: 2, scanHoldFrames: 12, sweep: 'center' },
  },
  {
    id: 'W5', label: 'Verdant Layers', seed: 91,
    tune: tuneWith({ surveySpeed: 0.5, surveyRange: 88, calmSpeed: 72 }),
    palette: PALETTE_VERDANT, panelSide: 'left', panelWidth: 360, logLines: 6,
    showShipStats: true, staging: { chartedGoal: 2, scanHoldFrames: 14, sweep: 'corners' },
  },
  {
    id: 'W6', label: 'Gold Expedition', seed: 55,
    tune: tuneWith({ systemCount: 12, hiddenCount: 5, clockSeconds: 300, fuelMax: 110 }),
    palette: PALETTE_GOLD, panelSide: 'right', panelWidth: 380, logLines: 8,
    showShipStats: true, staging: { chartedGoal: 3, scanHoldFrames: 12, sweep: 'center' },
  },
  {
    id: 'W7', label: 'Sprint Depth', seed: 37,
    tune: tuneWith({ clockSeconds: 150, thrustAccel: 195, maxSpeed: 330, surveySpeed: 0.5 }),
    palette: PALETTE_ICE, panelSide: 'right', panelWidth: 340, logLines: 4,
    showShipStats: false, staging: { chartedGoal: 2, scanHoldFrames: 8, sweep: 'center' },
  },
  {
    id: 'W8', label: 'Knife-Edge Depth', seed: 71,
    tune: tuneWith({ fuelMax: 70, thrustCost: 8, clockSeconds: 240, refillRate: 26 }),
    palette: PALETTE_VIOLET, panelSide: 'right', panelWidth: 360, logLines: 4,
    showShipStats: true, staging: { chartedGoal: 2, scanHoldFrames: 14, sweep: 'center' },
  },
  {
    id: 'W9', label: 'Quiet Console 3D', seed: 19,
    tune: tuneWith({ scanRadius: 210, revealRadius: 230, scanCooldown: 5 }),
    palette: PALETTE_EMBER, panelSide: 'right', panelWidth: 300, logLines: 3,
    showShipStats: false, staging: { chartedGoal: 2, scanHoldFrames: 12, sweep: 'center' },
  },
  {
    id: 'W10', label: 'Grand Tour Depth', seed: 67,
    tune: tuneWith({ clockSeconds: 360, fuelMax: 120, systemCount: 12, hiddenCount: 4 }),
    palette: PALETTE_GOLD, panelSide: 'left', panelWidth: 380, logLines: 8,
    showShipStats: true, staging: { chartedGoal: 3, scanHoldFrames: 14, sweep: 'corners' },
  },
];

export function resolveVariantConfig(mode, index) {
  const list = mode === '3d' ? PRESETS_3D : PRESETS_2D;
  const preset = list[(index - 1) % list.length];
  return {
    mode,
    id: preset.id,
    label: preset.label,
    seed: preset.seed,
    tune: { ...preset.tune },
    palette: { ...preset.palette },
    panelSide: preset.panelSide,
    panelWidth: preset.panelWidth,
    logLines: preset.logLines,
    showShipStats: preset.showShipStats,
    staging: { ...preset.staging },
  };
}

export function defaultVariantConfig() {
  return resolveVariantConfig('2d', 1);
}
