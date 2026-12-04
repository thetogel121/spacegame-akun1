// The screenshot scenes behind ?shot=cover|scan|survey|finale|start. Each one
// plays the real rules forward from a fresh chart, steered by a simple pilot
// (turn toward the goal, thrust when lined up, brake when close, scan when a
// hidden signal is near, detour to a depot when fuel runs low), so every
// frame is what real play looks like and the same seed plus config always
// stages the same frame. The cover goal, scan hold and sweep pattern come
// from the variant's staging config.
import { FIELD } from './config.js';
import { resetChart, stepChart } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const CAP_STEPS = 60 * 600;

function angleDifference(want, have) {
  let diff = want - have;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function nearestDepot(chart) {
  let best = null;
  let bestDistance = Infinity;
  for (const depot of chart.depots) {
    const d = Math.hypot(depot.x - chart.ship.x, depot.y - chart.ship.y);
    if (d < bestDistance) {
      bestDistance = d;
      best = depot;
    }
  }
  return best;
}

export function pilotInput(chart, cfg) {
  const tune = chart.tune;
  const ship = chart.ship;
  const speed = Math.hypot(ship.vx, ship.vy);
  const input = { left: false, right: false, thrust: false, brake: false, scan: false };
  let goal = null;
  let goalKind = 'system';
  // Fuel emergency: head for the nearest depot and crawl in slow.
  if (chart.dockedDepot && chart.fuel < tune.fuelMax * 0.9) {
    goal = chart.dockedDepot;
    goalKind = 'dock';
  } else if (chart.fuel < 45) {
    goal = nearestDepot(chart);
    goalKind = 'depot';
  }
  if (!goal) {
    for (const system of chart.systems) {
      if (system.revealed && !system.charted) {
        goal = system;
        break;
      }
    }
    if (goal && chart.surveyTarget === goal && speed > tune.calmSpeed * 0.8) {
      goalKind = 'brake';
    }
  }
  if (!goal) {
    const unrevealed = chart.systems.filter((system) => system.hidden && !system.revealed);
    if (unrevealed.length > 0) {
      goal = unrevealed[0];
      goalKind = 'scan-approach';
    }
  }
  if (!goal) {
    goalKind = 'sweep';
    if (cfg.staging.sweep === 'corners') {
      const corners = [
        { x: chart.map.x + 90, y: 90 },
        { x: chart.map.x + chart.map.width - 90, y: FIELD.height - 90 },
        { x: chart.map.x + 90, y: FIELD.height - 90 },
        { x: chart.map.x + chart.map.width - 90, y: 90 },
      ];
      goal = corners[Math.floor(chart.tick / 600) % corners.length];
    } else {
      goal = { x: chart.map.x + chart.map.width / 2, y: FIELD.height / 2 };
    }
  }
  const want = Math.atan2(goal.y - ship.y, goal.x - ship.x);
  const diff = angleDifference(want, ship.angle);
  if (diff > 0.08) input.right = true;
  else if (diff < -0.08) input.left = true;
  const dist = Math.hypot(goal.x - ship.x, goal.y - ship.y);
  if (goalKind === 'brake') {
    input.brake = true;
  } else if (goalKind === 'dock') {
    if (speed > 24) input.brake = true;
    else if (Math.abs(diff) < 0.6) input.thrust = true;
  } else if (goalKind === 'depot') {
    if (dist < 160 && speed > tune.depotCalmSpeed) input.brake = true;
    else if (Math.abs(diff) < 0.6) input.thrust = true;
  } else if (Math.abs(diff) < 0.6) {
    // Pre-brake on final approach: arrive slow enough to survey instead of
    // overshooting the survey ring and having to circle back.
    if (dist < 200 && speed > tune.calmSpeed) input.brake = true;
    else input.thrust = true;
  }
  // Scan whenever a hidden signal is in range and the scanner is ready.
  if (chart.scanCooldown <= 0 && chart.fuel >= tune.scanCost) {
    for (const system of chart.systems) {
      if (system.hidden && !system.revealed
        && Math.hypot(system.x - ship.x, system.y - ship.y) <= tune.revealRadius * 0.95) {
        input.scan = true;
        break;
      }
    }
  }
  return input;
}

function runSteps(chart, cfg, steps, stop) {
  for (let i = 0; i < steps; i += 1) {
    stepChart(chart, 1 / 60, pilotInput(chart, cfg));
    if (chart.over) return 'over';
    if (stop && stop()) return 'stop';
  }
  return 'cap';
}

// Wait out any scan cooldown, fire one scan, and hold it mid-ring. Returns
// false when the chart ended or the tanks ran dry first.
function fireFreshScan(chart, cfg) {
  let waited = 0;
  while (chart.scanCooldown > 0 && waited < 360) {
    stepChart(chart, 1 / 60, pilotInput(chart, cfg));
    waited += 1;
    if (chart.over) return false;
  }
  if (chart.fuel < chart.tune.scanCost || chart.scanCooldown > 0) return false;
  stepChart(chart, 1 / 60, { left: false, right: false, thrust: true, brake: false, scan: true });
  if (chart.scanPulse < 0 || chart.over) return false;
  const hold = Math.max(cfg.staging.scanHoldFrames, 19);
  for (let i = 0; i < hold; i += 1) {
    stepChart(chart, 1 / 60, pilotInput(chart, cfg));
    if (chart.over) break;
  }
  return true;
}

// Steer straight at a point (no survey/scan logic) until close or capped.
function steerToward(chart, targetX, targetY, capSteps) {
  for (let i = 0; i < capSteps; i += 1) {
    const ship = chart.ship;
    const want = Math.atan2(targetY - ship.y, targetX - ship.x);
    const diff = angleDifference(want, ship.angle);
    const speed = Math.hypot(ship.vx, ship.vy);
    const dist = Math.hypot(targetX - ship.x, targetY - ship.y);
    if (dist < 150) return true;
    const input = { left: diff < -0.08, right: diff > 0.08, thrust: false, brake: false, scan: false };
    if (Math.abs(diff) < 0.6) input.thrust = true;
    if (dist < 140 && speed > 120) input.brake = true;
    stepChart(chart, 1 / 60, input);
    if (chart.over) return false;
  }
  return false;
}

// Drive the chart until the staged condition holds, then return the screen
// the shot should draw on.
export function stageShot(name, chart, cfg) {
  const staging = cfg.staging;
  resetChart(chart);
  if (name === 'start') return SCREEN_TITLE;
  if (name === 'finale') {
    const result = runSteps(chart, cfg, CAP_STEPS, () => chart.chartedCount === chart.systems.length);
    if (result !== 'over' && !chart.over) {
      chart.clock = 0.01;
      stepChart(chart, 1 / 60, { left: false, right: false, thrust: false, brake: false, scan: false });
    }
    return SCREEN_OVER;
  }
  if (name === 'scan') {
    // Catch the FIRST scan that reveals a hidden signal, and hold it
    // mid-ring: waiting for a later scan lets the pilot chart the whole map
    // first and the chart ends before any scan frame is staged.
    runSteps(chart, cfg, CAP_STEPS, () => chart.scanPulse >= 0.15 && chart.scanRevealed > 0);
    let guard = 0;
    while (chart.scanPulse >= 0 && chart.scanPulse < 0.32 && guard < 30) {
      stepChart(chart, 1 / 60, pilotInput(chart, cfg));
      guard += 1;
      if (chart.over) break;
    }
    if (chart.scanPulse < 0) fireFreshScan(chart, cfg);
    return SCREEN_PLAY;
  }
  if (name === 'survey') {
    runSteps(chart, cfg, CAP_STEPS, () => chart.surveyTarget !== null && chart.surveyTarget.progress >= 0.45);
    return SCREEN_PLAY;
  }
  // Cover: reach the staging goal of charted systems, top the tanks back up
  // so the frame never shows a stranded ship, drift toward the middle of
  // the map so the scan ring sits in open space, then fire a fresh scan and
  // hold it mid-ring so the frame shows ship + worlds + numbers + log.
  runSteps(chart, cfg, CAP_STEPS, () => chart.chartedCount >= staging.chartedGoal);
  if (!chart.over && chart.fuel < 60) {
    runSteps(chart, cfg, 60 * 30, () => chart.fuel >= 60);
  }
  if (!chart.over) {
    steerToward(chart, chart.map.x + chart.map.width / 2, FIELD.height / 2, 60 * 6);
  }
  if (!chart.over) fireFreshScan(chart, cfg);
  return SCREEN_PLAY;
}
