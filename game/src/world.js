// The star chart itself: the ship, the systems worth reaching, the depots, the
// clock and the fuel. One fixed step moves the whole simulation; nothing here
// draws anything. All placement comes from the seeded generator and the
// variant's tuning, so a seed plus a config always builds the same chart.
import { FIELD, SCORE, STEP } from './config.js';
import { pickRandom, rangeRandom } from './random.js';

export const EVENT_SURVEYED = 1;
export const EVENT_SCANNED = 2;
export const EVENT_REFUELLED = 4;
export const EVENT_OVER = 8;
export const EVENT_REVEALED = 16;

const SYSTEM_NAMES = [
  'Vela Ember', 'Tarnow Deep', 'Ilex Reach', 'Sable Choir', 'Merrow Gate',
  'Ostara Drift', 'The Hollow Signal', 'Pale Cartographer', 'Ninth Bell', 'Quiet Orchard',
  'Twelfth Lantern', 'Ashen Meridian',
];
const SYSTEM_KINDS = ['ember', 'ocean', 'ringed', 'cradle', 'ember', 'ocean', 'anomaly', 'anomaly', 'ringed', 'cradle', 'ember', 'ocean'];
const SYSTEM_HUES = [18, 205, 150, 280, 32, 195, 300, 265, 45, 120, 10, 230];
const LOG_MAX = 40;

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function makeStarfield(random, tune, map) {
  const stars = [];
  for (let i = 0; i < tune.starCount; i += 1) {
    stars.push({
      x: map.x + random() * map.width,
      y: random() * FIELD.height,
      z: 0.4 + random() * 1.6,
      size: random() < 0.12 ? 2 : 1,
      twinkle: random() * Math.PI * 2,
      tint: pickRandom(random, ['#ffffff', '#cfe4ff', '#ffe9c4']),
    });
  }
  return stars;
}

function makeNebulae(random, tune, map) {
  const nebulae = [];
  for (let i = 0; i < tune.nebulaCount; i += 1) {
    nebulae.push({
      x: map.x + rangeRandom(random, 60, map.width - 60),
      y: rangeRandom(random, 60, FIELD.height - 60),
      radius: rangeRandom(random, 90, 190),
      hue: pickRandom(random, [210, 265, 175, 300]),
      z: 1.6,
    });
  }
  return nebulae;
}

function placeSystems(random, tune, map) {
  const rim = [
    [0.10, 0.14], [0.90, 0.14], [0.10, 0.85], [0.90, 0.85],
  ];
  const inner = [
    [0.34, 0.27], [0.61, 0.18], [0.75, 0.42],
    [0.37, 0.64], [0.64, 0.71], [0.22, 0.46],
    [0.5, 0.52], [0.82, 0.6],
  ];
  const spots = [...rim, ...inner];
  const placed = [];
  for (let i = 0; i < tune.systemCount; i += 1) {
    const spot = spots[i % spots.length];
    const jitterX = rangeRandom(random, -26, 26);
    const jitterY = rangeRandom(random, -22, 22);
    const tier = i < 4 ? 'rim' : i < 7 ? 'mid' : 'inner';
    placed.push({
      id: i,
      name: SYSTEM_NAMES[i % SYSTEM_NAMES.length],
      kind: SYSTEM_KINDS[i % SYSTEM_KINDS.length],
      hue: SYSTEM_HUES[i % SYSTEM_HUES.length],
      x: map.x + spot[0] * map.width + jitterX,
      y: spot[1] * FIELD.height + jitterY,
      z: 0.8 + random() * 0.6,
      radius: tier === 'rim' ? 26 : tier === 'mid' ? 22 : 18,
      hidden: i >= tune.systemCount - tune.hiddenCount,
      revealed: i < tune.systemCount - tune.hiddenCount,
      charted: false,
      progress: 0,
      dataValue: tier === 'rim' ? 35 : tier === 'mid' ? 22 : 12,
      samples: SYSTEM_KINDS[i % SYSTEM_KINDS.length] === 'anomaly' ? 3 : SYSTEM_KINDS[i % SYSTEM_KINDS.length] === 'ringed' ? 2 : 1,
      tier,
    });
  }
  return placed;
}

function makeDepots(random, map) {
  const spots = [
    { fx: 0.51, fy: 0.35, name: 'Depot Aurelia' },
    { fx: 0.72, fy: 0.65, name: 'Depot Kestrel' },
  ];
  return spots.map((spot) => ({
    x: map.x + spot.fx * map.width + rangeRandom(random, -16, 16),
    y: spot.fy * FIELD.height + rangeRandom(random, -14, 14),
    z: 1.0,
    name: spot.name,
    radius: 15,
  }));
}

export function createStarChart(random, cfg) {
  const map = cfg.panelSide === 'left'
    ? { x: cfg.panelWidth, width: FIELD.width - cfg.panelWidth }
    : { x: 0, width: FIELD.width - cfg.panelWidth };
  const chart = {
    cfg,
    tune: cfg.tune,
    map,
    stars: makeStarfield(random, cfg.tune, map),
    nebulae: makeNebulae(random, cfg.tune, map),
    systems: placeSystems(random, cfg.tune, map),
    depots: makeDepots(random, map),
    ship: null,
    fuel: cfg.tune.fuelMax,
    clock: cfg.tune.clockSeconds,
    tick: 0,
    data: 0,
    samples: 0,
    chartedCount: 0,
    scanCooldown: 0,
    scanPulse: -1,
    scanRevealed: 0,
    navTarget: null,
    surveyTarget: null,
    dockedDepot: null,
    log: [],
    over: false,
    won: false,
    thrusting: false,
    braking: false,
  };
  resetChart(chart);
  return chart;
}

export function resetChart(chart) {
  const tune = chart.tune;
  chart.ship = {
    x: chart.map.x + chart.map.width / 2,
    y: FIELD.height / 2,
    vx: 0, vy: 0, angle: -Math.PI / 2, trail: [],
  };
  chart.fuel = tune.fuelMax;
  chart.clock = tune.clockSeconds;
  chart.tick = 0;
  chart.data = 0;
  chart.samples = 0;
  chart.chartedCount = 0;
  chart.scanCooldown = 0;
  chart.scanPulse = -1;
  chart.scanRevealed = 0;
  chart.navTarget = null;
  chart.surveyTarget = null;
  chart.dockedDepot = null;
  chart.log = [];
  chart.over = false;
  chart.won = false;
  chart.thrusting = false;
  chart.braking = false;
  for (const system of chart.systems) {
    system.charted = false;
    system.progress = 0;
    system.revealed = !system.hidden;
  }
  addLog(chart, 'Survey window open. Chart the rim systems before the clock runs out.');
}

export function addLog(chart, text) {
  chart.log.unshift({ tick: chart.tick, text });
  if (chart.log.length > LOG_MAX) chart.log.length = LOG_MAX;
}

export function chartScore(chart) {
  return chart.data + chart.samples * SCORE.perSample + chart.chartedCount * SCORE.perCharted;
}

export function nearestSystem(chart, x, y, onlyRevealed) {
  let best = null;
  let bestDistance = Infinity;
  for (const system of chart.systems) {
    if (onlyRevealed && !system.revealed) continue;
    const d = distance(x, y, system.x, system.y);
    if (d < bestDistance) {
      bestDistance = d;
      best = system;
    }
  }
  return best === null ? null : { system: best, distance: bestDistance };
}

function steerShip(chart, dt, input) {
  const tune = chart.tune;
  const ship = chart.ship;
  if (input.left) ship.angle -= tune.turnRate * dt;
  if (input.right) ship.angle += tune.turnRate * dt;
  chart.thrusting = false;
  chart.braking = false;
  if (input.thrust && chart.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * tune.thrustAccel * dt;
    ship.vy += Math.sin(ship.angle) * tune.thrustAccel * dt;
    chart.fuel = Math.max(0, chart.fuel - tune.thrustCost * dt);
    chart.thrusting = true;
  }
  if (input.brake) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 1) {
      const cut = Math.min(speed, 190 * dt);
      ship.vx -= (ship.vx / speed) * cut;
      ship.vy -= (ship.vy / speed) * cut;
      chart.fuel = Math.max(0, chart.fuel - tune.brakeCost * dt);
      chart.braking = true;
    }
  }
  const drag = 1 - tune.drag * dt;
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > tune.maxSpeed) {
    ship.vx = (ship.vx / speed) * tune.maxSpeed;
    ship.vy = (ship.vy / speed) * tune.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  const margin = tune.shipRadius + 4;
  const left = chart.map.x + margin;
  const right = chart.map.x + chart.map.width - margin;
  if (ship.x < left) { ship.x = left; ship.vx = Math.abs(ship.vx) * 0.4; }
  if (ship.x > right) { ship.x = right; ship.vx = -Math.abs(ship.vx) * 0.4; }
  if (ship.y < margin) { ship.y = margin; ship.vy = Math.abs(ship.vy) * 0.4; }
  if (ship.y > FIELD.height - margin) { ship.y = FIELD.height - margin; ship.vy = -Math.abs(ship.vy) * 0.4; }
  ship.trail.unshift({ x: ship.x, y: ship.y });
  if (ship.trail.length > 14) ship.trail.length = 14;
}

function runScan(chart) {
  const tune = chart.tune;
  if (chart.scanCooldown > 0 || chart.fuel < tune.scanCost) return 0;
  chart.fuel = Math.max(0, chart.fuel - tune.scanCost);
  chart.scanCooldown = tune.scanCooldown;
  chart.scanPulse = 0;
  let revealed = 0;
  for (const system of chart.systems) {
    if (!system.revealed && distance(chart.ship.x, chart.ship.y, system.x, system.y) <= tune.revealRadius) {
      system.revealed = true;
      revealed += 1;
      addLog(chart, `Scan revealed ${system.name} — ${system.kind} signature.`);
    }
  }
  if (revealed === 0) addLog(chart, 'Scan complete. No new signatures in range.');
  chart.scanRevealed = revealed;
  return EVENT_SCANNED | (revealed > 0 ? EVENT_REVEALED : 0);
}

function runSurvey(chart, dt) {
  const tune = chart.tune;
  const ship = chart.ship;
  const speed = Math.hypot(ship.vx, ship.vy);
  chart.surveyTarget = null;
  let events = 0;
  for (const system of chart.systems) {
    if (!system.revealed || system.charted) continue;
    const d = distance(ship.x, ship.y, system.x, system.y);
    if (d <= tune.surveyRange) {
      chart.surveyTarget = system;
      if (speed <= tune.calmSpeed) {
        system.progress = Math.min(1, system.progress + tune.surveySpeed * dt);
        if (system.progress >= 1) {
          system.charted = true;
          chart.chartedCount += 1;
          chart.data += system.dataValue;
          chart.samples += system.samples;
          addLog(chart, `Surveyed ${system.name}: +${system.dataValue} data, +${system.samples} sample${system.samples === 1 ? '' : 's'}.`);
          events |= EVENT_SURVEYED;
        }
      } else {
        system.progress = Math.max(0, system.progress - tune.surveySpeed * dt * 0.5);
      }
    }
  }
  return events;
}

function runDepots(chart, dt) {
  const tune = chart.tune;
  const ship = chart.ship;
  const speed = Math.hypot(ship.vx, ship.vy);
  chart.dockedDepot = null;
  let events = 0;
  for (const depot of chart.depots) {
    const d = distance(ship.x, ship.y, depot.x, depot.y);
    if (d <= tune.depotRange && speed <= tune.depotCalmSpeed && chart.fuel < tune.fuelMax) {
      chart.dockedDepot = depot;
      const before = chart.fuel;
      chart.fuel = Math.min(tune.fuelMax, chart.fuel + tune.refillRate * dt);
      // One "tanks full" line per docking visit, not one per top-up: the
      // pilot hovers at the depot and would otherwise spam the log.
      if (before < tune.fuelMax && chart.fuel >= tune.fuelMax && chart.tick - (chart.refuelLogTick || -1e9) > 300) {
        chart.refuelLogTick = chart.tick;
        addLog(chart, `Refuelled at ${depot.name}. Tanks full.`);
        events |= EVENT_REFUELLED;
      }
    }
  }
  return events;
}

// Advance the chart one fixed step. `input` is {left,right,thrust,brake,scan}.
// Returns a bitmask of events that happened on this step.
export function stepChart(chart, dt, input) {
  if (chart.over) return 0;
  const tune = chart.tune;
  chart.tick += 1;
  chart.clock = Math.max(0, chart.clock - dt);
  if (chart.scanCooldown > 0) chart.scanCooldown = Math.max(0, chart.scanCooldown - dt);
  if (chart.scanPulse >= 0) {
    chart.scanPulse += dt;
    if (chart.scanPulse > tune.ringSeconds) chart.scanPulse = -1;
  }
  steerShip(chart, dt, input);
  // Emergency cells: running dry never strands the ship — a slow trickle
  // buys just enough thrust to limp to a depot, at the cost of clock.
  if (chart.fuel <= 0) {
    chart.fuel = Math.min(tune.emergencyCap, chart.fuel + tune.emergencyRate * dt);
  }
  let events = 0;
  if (input.scan) events |= runScan(chart);
  events |= runSurvey(chart, dt);
  events |= runDepots(chart, dt);
  if (chart.clock <= 0 || chart.chartedCount === chart.systems.length) {
    chart.over = true;
    chart.won = chart.chartedCount === chart.systems.length;
    addLog(chart, chart.won
      ? 'Full chart complete. Every system surveyed.'
      : 'Survey window closed. The chart goes home as it stands.');
    return events | EVENT_OVER;
  }
  return events;
}

export function stepLength() {
  return STEP;
}
