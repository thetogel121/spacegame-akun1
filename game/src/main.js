// Boot, the frame loop, and the deterministic shot mode. The variant comes
// from ?variant=N&mode=2d|3d (default: V1, 2D); ?seed= overrides the map
// seed. In shot mode (?shot=cover|scan|survey|finale|start) the chart is
// staged by the autopilot, drawn once, and window.__shotReady is set, so a
// headless capture gets exactly the same frame every time.
import { createStarChart, resetChart, stepChart } from './world.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, scanButtonRect } from './render.js';
import { createDepthRenderer } from './render3d.js';
import { createMulberry32 } from './random.js';
import { createInput } from './input.js';
import { defaultVariantConfig, resolveVariantConfig } from './variants.js';
import { stageShot } from './shots.js';

const FIELD_WIDTH = 1280;
const FIELD_HEIGHT = 720;
const STEP_SECONDS = 1 / 60;

function parseConfig() {
  const params = new URLSearchParams(location.search);
  const mode = params.get('mode') === '3d' ? '3d' : '2d';
  // No parameters: play the shipped configuration, the duel winner (V6).
  // ?variant=N&mode=2d|3d still selects any of the twenty presets.
  const index = Math.max(1, parseInt(params.get('variant') || '6', 10) || 6);
  const cfg = resolveVariantConfig(mode, index);
  const seedParam = params.get('seed');
  if (seedParam !== null && seedParam !== '') cfg.seed = parseInt(seedParam, 10) || 0;
  return { cfg, params };
}

function boot() {
  const { cfg, params } = parseConfig();
  const canvas = document.getElementById('game');
  canvas.width = FIELD_WIDTH;
  canvas.height = FIELD_HEIGHT;
  const random = createMulberry32(cfg.seed);
  const chart = createStarChart(random, cfg);
  const renderer = cfg.mode === '3d' ? createDepthRenderer(canvas, cfg) : createRenderer(canvas, cfg);
  const input = createInput();
  let screen = SCREEN_TITLE;
  let last = 0;
  let accumulator = 0;

  function launch() {
    resetChart(chart);
    screen = SCREEN_PLAY;
  }

  function setNavFromClick(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * FIELD_WIDTH;
    const y = ((clientY - rect.top) / rect.height) * FIELD_HEIGHT;
    const button = scanButtonRect();
    if (x >= button.x && x <= button.x + button.width && y >= button.y && y <= button.y + button.height) {
      input.scan = true;
      return;
    }
    let best = null;
    let bestDistance = 46;
    for (const system of chart.systems) {
      if (!system.revealed) continue;
      const d = Math.hypot(system.x - x, system.y - y);
      if (d < bestDistance) {
        bestDistance = d;
        best = system;
      }
    }
    if (best) chart.navTarget = best.id;
  }

  canvas.addEventListener('click', (event) => {
    if (screen === SCREEN_TITLE) launch();
    else if (screen === SCREEN_OVER) launch();
    else if (screen === SCREEN_PLAY) setNavFromClick(event.clientX, event.clientY);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && screen === SCREEN_TITLE) launch();
    if ((event.key === 'p' || event.key === 'P') && (screen === SCREEN_PLAY || screen === SCREEN_PAUSED)) {
      screen = screen === SCREEN_PLAY ? SCREEN_PAUSED : SCREEN_PLAY;
    }
    if ((event.key === 'r' || event.key === 'R') && (screen === SCREEN_PLAY || screen === SCREEN_OVER || screen === SCREEN_PAUSED)) launch();
  });

  const shot = params.get('shot');
  if (shot) {
    screen = stageShot(shot, chart, cfg);
    renderer.draw(chart, screen);
    window.__shotReady = true;
    return;
  }

  function frame(time) {
    requestAnimationFrame(frame);
    if (last === 0) last = time;
    let elapsed = (time - last) / 1000;
    last = time;
    if (elapsed > 0.25) elapsed = 0.25;
    if (screen !== SCREEN_PLAY) {
      renderer.draw(chart, screen);
      return;
    }
    accumulator += elapsed;
    while (accumulator >= STEP_SECONDS) {
      accumulator -= STEP_SECONDS;
      stepChart(chart, STEP_SECONDS, input);
      input.scan = false;
      if (chart.over) screen = SCREEN_OVER;
    }
    renderer.draw(chart, screen);
  }
  requestAnimationFrame(frame);
  window.__starfarer = { chart, cfg };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}

export { defaultVariantConfig };
