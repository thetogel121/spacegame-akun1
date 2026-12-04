// The pseudo-3D view of the same chart: a hand-rolled perspective projection
// on canvas 2D, no library. The camera stays anchored on the map centre, so
// the whole chart reads in one frame exactly like the 2D view; depth comes
// from per-point scaling (near worlds loom, far worlds shrink), drop shadows
// on a tilted floor, a faint perspective grid, and parallax star layers. The
// console panel is the same 2D console, so the numbers stay readable.
import { FIELD, FONT } from './config.js';
import { chartScore } from './world.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_TITLE, drawConsolePanel, scanButtonRect, setConsoleTheme } from './render.js';

export { SCREEN_OVER, SCREEN_PAUSED, SCREEN_TITLE, scanButtonRect };

const SPREAD = 0.32;

function project(centre, wx, wy, z) {
  const scale = 1 / (1 + (z - 1) * SPREAD);
  return {
    x: centre.x + (wx - centre.x) * scale,
    y: centre.y + (wy - centre.y) * scale * 0.96,
    scale,
  };
}

function drawFloorGrid(ctx, chart, centre) {
  const map = chart.map;
  ctx.save();
  ctx.strokeStyle = 'rgba(120, 150, 200, 0.07)';
  ctx.lineWidth = 1;
  for (let gx = map.x; gx <= map.x + map.width; gx += 160) {
    const a = project(centre, gx, 0, 1.5);
    const b = project(centre, gx, FIELD.height, 1.5);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  for (let gy = 0; gy <= FIELD.height; gy += 160) {
    const a = project(centre, map.x, gy, 1.5);
    const b = project(centre, map.x + map.width, gy, 1.5);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawDepthStarfield(ctx, chart, centre) {
  const far = chart.stars.filter((star) => star.z >= 1.1);
  const near = chart.stars.filter((star) => star.z < 1.1);
  for (const group of [far, near]) {
    for (const star of group) {
      const p = project(centre, star.x, star.y, star.z);
      if (p.x < chart.map.x - 4 || p.x > chart.map.x + chart.map.width + 4 || p.y < -4 || p.y > FIELD.height + 4) continue;
      const twinkle = 0.55 + 0.45 * Math.sin(chart.tick * 0.05 + star.twinkle);
      ctx.globalAlpha = twinkle * Math.min(1, 1.3 - star.z * 0.35);
      ctx.fillStyle = star.tint;
      const size = Math.max(1, star.size * p.scale);
      ctx.fillRect(p.x, p.y, size, size);
    }
  }
  ctx.globalAlpha = 1;
}

function drawDepthNebulae(ctx, chart, centre) {
  for (const nebula of chart.nebulae) {
    const p = project(centre, nebula.x, nebula.y, nebula.z);
    const radius = nebula.radius * p.scale;
    if (radius < 8) continue;
    const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius);
    gradient.addColorStop(0, `hsla(${nebula.hue}, 70%, 42%, 0.14)`);
    gradient.addColorStop(1, `hsla(${nebula.hue}, 70%, 42%, 0)`);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDepthPlanet(ctx, chart, system, centre, palette) {
  const p = project(centre, system.x, system.y, system.z);
  const radius = Math.max(6, system.radius * p.scale);
  if (p.x < chart.map.x - radius * 2 || p.x > chart.map.x + chart.map.width + radius * 2 || p.y < -radius * 2 || p.y > FIELD.height + radius * 2) return null;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + radius * 1.15, radius * 1.1, radius * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();
  const glow = ctx.createRadialGradient(p.x, p.y, radius * 0.2, p.x, p.y, radius * 1.9);
  glow.addColorStop(0, `hsla(${system.hue}, 80%, 60%, 0.35)`);
  glow.addColorStop(1, `hsla(${system.hue}, 80%, 60%, 0)`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, radius * 1.9, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(p.x - radius * 0.35, p.y - radius * 0.4, radius * 0.1, p.x, p.y, radius);
  body.addColorStop(0, `hsl(${system.hue}, 65%, 72%)`);
  body.addColorStop(0.55, `hsl(${system.hue}, 60%, 52%)`);
  body.addColorStop(1, `hsl(${system.hue}, 55%, 30%)`);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  if (system.kind === 'ember' || system.kind === 'ocean') {
    for (let band = -1; band <= 1; band += 1) {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + band * radius * 0.45, radius * 1.05, radius * 0.3, 0.15, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
  if (system.kind === 'ringed') {
    ctx.strokeStyle = `hsla(${system.hue}, 70%, 75%, 0.85)`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, radius * 1.65, radius * 0.55, -0.4, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (system.charted) {
    ctx.strokeStyle = palette.gold;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.fillStyle = palette.ink;
  ctx.font = `bold ${Math.max(11, Math.round(14 * p.scale))}px ${FONT.body}`;
  ctx.textAlign = 'center';
  ctx.fillText(system.name.toUpperCase(), p.x, p.y - radius - 12);
  if (system.charted) {
    ctx.fillStyle = palette.gold;
    ctx.font = `bold 11px ${FONT.body}`;
    ctx.fillText('✓ CHARTED', p.x, p.y + radius + 24);
  } else if (p.scale > 0.8) {
    ctx.fillStyle = palette.dim;
    ctx.font = `11px ${FONT.body}`;
    const tag = system.kind === 'anomaly' ? 'ANOMALY' : `${system.tier.toUpperCase()} SYSTEM`;
    ctx.fillText(tag, p.x, p.y - radius - 26);
  }
  return p;
}

function drawDepthDepot(ctx, chart, depot, centre, palette) {
  const p = project(centre, depot.x, depot.y, depot.z);
  const radius = Math.max(7, depot.radius * p.scale);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + radius + 8, radius, radius * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  const blink = Math.sin(chart.tick * 0.08) > 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.strokeStyle = palette.cyan;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let side = 0; side < 6; side += 1) {
    const a = (side / 6) * Math.PI * 2;
    const px = Math.cos(a) * radius;
    const py = Math.sin(a) * radius;
    if (side === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = blink ? palette.ok : palette.dim;
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = palette.ink;
  ctx.font = `bold 12px ${FONT.body}`;
  ctx.textAlign = 'center';
  ctx.fillText(depot.name.toUpperCase(), p.x, p.y - radius - 10);
  ctx.fillStyle = palette.cyan;
  ctx.font = `11px ${FONT.body}`;
  ctx.fillText('REFUEL', p.x, p.y + radius + 18);
}

function drawDepthShip(ctx, chart, centre, palette) {
  const ship = chart.ship;
  const p = project(centre, ship.x, ship.y, 1.0);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 26, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.strokeStyle = 'rgba(92, 232, 255, 0.4)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  let first = true;
  for (const point of ship.trail) {
    const tp = project(centre, point.x, point.y, 1.0);
    if (first) { ctx.moveTo(tp.x, tp.y); first = false; }
    else ctx.lineTo(tp.x, tp.y);
  }
  ctx.stroke();
  ctx.translate(p.x, p.y);
  ctx.rotate(ship.angle);
  ctx.scale(1.25, 1.25);
  if (chart.thrusting) {
    const flicker = 12 + 6 * Math.sin(chart.tick * 0.9);
    const flame = ctx.createLinearGradient(-10, 0, -10 - flicker, 0);
    flame.addColorStop(0, '#ffd27d');
    flame.addColorStop(0.5, palette.thrust);
    flame.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-9, -5);
    ctx.lineTo(-10 - flicker, 0);
    ctx.lineTo(-9, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#dfe9ff';
  ctx.strokeStyle = '#0a1226';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-6, -8);
  ctx.lineTo(-12, -13);
  ctx.lineTo(-9, -4);
  ctx.lineTo(-14, 0);
  ctx.lineTo(-9, 4);
  ctx.lineTo(-12, 13);
  ctx.lineTo(-6, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = palette.cyan;
  ctx.beginPath();
  ctx.ellipse(4, 0, 5, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  return p;
}

function drawDepthScanPulse(ctx, chart, shipScreen) {
  const tune = chart.tune;
  if (chart.scanPulse < 0) return;
  const fraction = chart.scanPulse / tune.ringSeconds;
  ctx.strokeStyle = `rgba(92, 232, 255, ${(1 - fraction) * 0.9})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(shipScreen.x, shipScreen.y, fraction * tune.scanRadius, fraction * tune.scanRadius * 0.9, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawDepthSurveyRing(ctx, chart, centre, palette) {
  const tune = chart.tune;
  const target = chart.surveyTarget;
  if (!target) return;
  const p = project(centre, target.x, target.y, target.z);
  const radius = Math.max(8, (target.radius + 14) * p.scale);
  const speed = Math.hypot(chart.ship.vx, chart.ship.vy);
  const calm = speed <= tune.calmSpeed;
  ctx.strokeStyle = calm ? palette.gold : palette.danger;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, radius, radius * 0.9, 0, -Math.PI / 2, -Math.PI / 2 + target.progress * Math.PI * 2);
  ctx.stroke();
  ctx.font = `bold 13px ${FONT.body}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = calm ? palette.gold : palette.danger;
  const label = calm
    ? `SURVEYING ${target.name.toUpperCase()} — ${Math.round(target.progress * 100)}%`
    : 'TOO FAST — EASE OFF TO SURVEY';
  const labelWidth = ctx.measureText(label).width;
  const mapLeft = chart.map.x + labelWidth / 2 + 8;
  const mapRight = chart.map.x + chart.map.width - labelWidth / 2 - 8;
  const labelX = Math.max(mapLeft, Math.min(mapRight, p.x));
  ctx.fillText(label, labelX, p.y + radius + 22);
}

function drawDepthNavLine(ctx, chart, centre, palette, shipScreen) {
  if (!chart.navTarget) return;
  const target = chart.systems.find((system) => system.id === chart.navTarget);
  if (!target || !target.revealed) return;
  const p = project(centre, target.x, target.y, target.z);
  ctx.save();
  ctx.strokeStyle = 'rgba(92, 232, 255, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.moveTo(shipScreen.x, shipScreen.y);
  ctx.lineTo(p.x, p.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = `bold 12px ${FONT.mono}`;
  ctx.fillStyle = palette.cyan;
  ctx.textAlign = 'center';
  const dist = Math.round(Math.hypot(target.x - chart.ship.x, target.y - chart.ship.y));
  ctx.fillText(`NAV ▸ ${target.name.toUpperCase()} — ${dist}`, (shipScreen.x + p.x) / 2, (shipScreen.y + p.y) / 2 - 8);
  ctx.restore();
}

function drawDepthTitle(ctx, chart, palette) {
  const map = chart.map;
  const centreX = map.x + map.width / 2;
  ctx.fillStyle = 'rgba(4, 7, 16, 0.66)';
  ctx.fillRect(map.x, 0, map.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = palette.gold;
  ctx.font = `bold 54px ${FONT.head}`;
  ctx.fillText('STARFARER CHART', centreX, 210);
  ctx.fillStyle = palette.ink;
  ctx.font = `19px ${FONT.body}`;
  ctx.fillText('A deep survey across Sector Kestrel-9 — in depth', centreX, 246);
  ctx.fillStyle = palette.dim;
  ctx.font = `15px ${FONT.body}`;
  ctx.fillText('Fly the survey ship through layered space. Scan for hidden signals. Ease off to survey.', centreX, 292);
  ctx.fillText('Near worlds loom large; far worlds shrink toward the horizon. The rim pays the most. Run dry and emergency cells trickle back.', centreX, 316);
  ctx.fillStyle = palette.cyan;
  ctx.font = `bold 16px ${FONT.body}`;
  ctx.fillText('WASD / ARROWS — fly      SPACE — scan      CLICK a system — set NAV', centreX, 364);
  ctx.fillStyle = palette.ink;
  ctx.font = `bold 20px ${FONT.head}`;
  if (Math.sin(chart.tick * 0.08) > -0.2) ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', centreX, 416);
}

function drawDepthOver(ctx, chart, palette) {
  const map = chart.map;
  ctx.fillStyle = 'rgba(4, 7, 16, 0.78)';
  ctx.fillRect(map.x, 0, map.width, FIELD.height);
  const boxW = 560;
  const boxH = 330;
  const boxX = map.x + (map.width - boxW) / 2;
  const boxY = 170;
  ctx.fillStyle = '#0d1526';
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 10);
  ctx.fill();
  ctx.strokeStyle = palette.gold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 10);
  ctx.stroke();
  const centreX = map.x + map.width / 2;
  ctx.textAlign = 'center';
  ctx.fillStyle = palette.gold;
  ctx.font = `bold 34px ${FONT.head}`;
  ctx.fillText(chart.won ? 'FULL CHART COMPLETE' : 'SURVEY WINDOW CLOSED', centreX, boxY + 52);
  ctx.fillStyle = palette.dim;
  ctx.font = `14px ${FONT.body}`;
  ctx.fillText(chart.won ? 'Every system in Sector Kestrel-9 now bears your name.' : 'The chart goes home as it stands.', centreX, boxY + 80);
  const rows = [
    ['DATA GATHERED', `${chart.data}`],
    ['SAMPLES', `${chart.samples}`],
    ['SYSTEMS CHARTED', `${chart.chartedCount} / ${chart.systems.length}`],
    ['FINAL SCORE', `${chartScore(chart)}`],
  ];
  let rowY = boxY + 126;
  for (const [label, value] of rows) {
    ctx.fillStyle = palette.faint;
    ctx.font = `13px ${FONT.body}`;
    ctx.textAlign = 'left';
    ctx.fillText(label, boxX + 56, rowY);
    ctx.fillStyle = palette.ink;
    ctx.font = `bold 20px ${FONT.mono}`;
    ctx.textAlign = 'right';
    ctx.fillText(value, boxX + boxW - 56, rowY);
    rowY += 36;
  }
  ctx.fillStyle = palette.cyan;
  ctx.font = `bold 16px ${FONT.body}`;
  ctx.textAlign = 'center';
  ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', centreX, boxY + boxH - 26);
}

export function createDepthRenderer(canvas, cfg) {
  setConsoleTheme(cfg);
  const ctx = canvas.getContext('2d');
  const palette = cfg.palette;
  function draw(chart, screen) {
    const map = chart.map;
    const centre = { x: map.x + map.width / 2, y: FIELD.height / 2 };
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, palette.spaceEdge);
    gradient.addColorStop(1, palette.space);
    ctx.fillStyle = gradient;
    ctx.fillRect(map.x, 0, map.width, FIELD.height);
    ctx.save();
    ctx.beginPath();
    ctx.rect(map.x, 0, map.width, FIELD.height);
    ctx.clip();
    drawFloorGrid(ctx, chart, centre);
    drawDepthNebulae(ctx, chart, centre);
    drawDepthStarfield(ctx, chart, centre);
    const ordered = [...chart.systems].sort((a, b) => b.z - a.z);
    for (const system of ordered) {
      if (system.revealed) drawDepthPlanet(ctx, chart, system, centre, palette);
    }
    for (const depot of chart.depots) drawDepthDepot(ctx, chart, depot, centre, palette);
    const shipScreen = drawDepthShip(ctx, chart, centre, palette);
    if (screen !== SCREEN_TITLE) {
      drawDepthNavLine(ctx, chart, centre, palette, shipScreen);
      drawDepthScanPulse(ctx, chart, shipScreen);
      drawDepthSurveyRing(ctx, chart, centre, palette);
    }
    ctx.restore();
    drawConsolePanel(ctx, chart, chart.scanCooldown <= 0);
    if (screen === SCREEN_TITLE) drawDepthTitle(ctx, chart, palette);
    if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(4, 7, 16, 0.6)';
      ctx.fillRect(map.x, 0, map.width, FIELD.height);
      ctx.textAlign = 'center';
      ctx.fillStyle = palette.ink;
      ctx.font = `bold 44px ${FONT.head}`;
      ctx.fillText('PAUSED', centre.x, 340);
    }
    if (screen === SCREEN_OVER) drawDepthOver(ctx, chart, palette);
  }
  return { draw };
}
