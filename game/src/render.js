// Every pixel of Starfarer Chart in 2D: the star map, the survey ship, the
// systems and the console panel. Drawing only reads the chart; it never
// changes it. The active theme (palette, panel side, console density) comes
// from the variant config through setConsoleTheme, so one renderer serves
// every 2D variant.
import { FIELD, FONT } from './config.js';
import { chartScore } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

let THEME = null;

export function setConsoleTheme(cfg) {
  THEME = {
    palette: cfg.palette,
    panelSide: cfg.panelSide,
    panelWidth: cfg.panelWidth,
    logLines: cfg.logLines,
    showShipStats: cfg.showShipStats,
  };
}

function panelGeometry() {
  const width = THEME.panelWidth;
  const x = THEME.panelSide === 'left' ? 0 : FIELD.width - width;
  return { x, pad: 16, width };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStarfield(ctx, chart) {
  const P = THEME.palette;
  void P;
  for (const star of chart.stars) {
    const twinkle = 0.55 + 0.45 * Math.sin(chart.tick * 0.05 + star.twinkle);
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = star.tint;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

function drawNebulae(ctx, chart) {
  for (const nebula of chart.nebulae) {
    const gradient = ctx.createRadialGradient(nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.radius);
    gradient.addColorStop(0, `hsla(${nebula.hue}, 70%, 42%, 0.16)`);
    gradient.addColorStop(1, `hsla(${nebula.hue}, 70%, 42%, 0)`);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(nebula.x, nebula.y, nebula.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlanetBody(ctx, system, time) {
  const { x, y, radius, hue, kind } = system;
  const glow = ctx.createRadialGradient(x, y, radius * 0.2, x, y, radius * 1.9);
  glow.addColorStop(0, `hsla(${hue}, 80%, 60%, 0.35)`);
  glow.addColorStop(1, `hsla(${hue}, 80%, 60%, 0)`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, radius * 1.9, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(x - radius * 0.35, y - radius * 0.4, radius * 0.1, x, y, radius);
  body.addColorStop(0, `hsl(${hue}, 65%, 72%)`);
  body.addColorStop(0.55, `hsl(${hue}, 60%, 52%)`);
  body.addColorStop(1, `hsl(${hue}, 55%, 30%)`);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  if (kind === 'ember' || kind === 'ocean') {
    for (let band = -1; band <= 1; band += 1) {
      ctx.beginPath();
      ctx.ellipse(x, y + band * radius * 0.45, radius * 1.05, radius * 0.3, 0.15, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  if (kind === 'cradle') {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (const [cx, cy, cr] of [[-0.4, -0.2, 0.18], [0.3, 0.35, 0.14], [0.45, -0.35, 0.1]]) {
      ctx.beginPath();
      ctx.arc(x + cx * radius, y + cy * radius, cr * radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (kind === 'anomaly') {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1.5;
    const pulse = radius * (0.55 + 0.1 * Math.sin(time * 0.12));
    ctx.beginPath();
    ctx.arc(x, y, pulse, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  if (kind === 'ringed') {
    ctx.strokeStyle = `hsla(${hue}, 70%, 75%, 0.85)`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y, radius * 1.65, radius * 0.55, -0.4, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawSystem(ctx, chart, system) {
  const P = THEME.palette;
  if (!system.revealed) return;
  drawPlanetBody(ctx, system, chart.tick);
  if (system.charted) {
    ctx.strokeStyle = P.gold;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(system.x, system.y, system.radius + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = P.gold;
    ctx.font = `bold 11px ${FONT.body}`;
    ctx.textAlign = 'center';
    ctx.fillText('✓ CHARTED', system.x, system.y + system.radius + 24);
  }
  ctx.fillStyle = P.ink;
  ctx.font = `bold 14px ${FONT.body}`;
  ctx.textAlign = 'center';
  ctx.fillText(system.name.toUpperCase(), system.x, system.y - system.radius - 12);
  ctx.fillStyle = P.dim;
  ctx.font = `11px ${FONT.body}`;
  const tag = system.kind === 'anomaly' ? 'ANOMALY' : `${system.tier.toUpperCase()} SYSTEM`;
  ctx.fillText(tag, system.x, system.y - system.radius - 26);
}

function drawDepot(ctx, chart, depot) {
  const P = THEME.palette;
  const blink = Math.sin(chart.tick * 0.08) > 0;
  ctx.save();
  ctx.translate(depot.x, depot.y);
  ctx.strokeStyle = P.cyan;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let side = 0; side < 6; side += 1) {
    const a = (side / 6) * Math.PI * 2;
    const px = Math.cos(a) * depot.radius;
    const py = Math.sin(a) * depot.radius;
    if (side === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = P.dim;
  ctx.beginPath();
  ctx.moveTo(-depot.radius - 8, 0);
  ctx.lineTo(-depot.radius + 2, 0);
  ctx.moveTo(depot.radius - 2, 0);
  ctx.lineTo(depot.radius + 8, 0);
  ctx.stroke();
  ctx.fillStyle = blink ? P.ok : P.dim;
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = P.ink;
  ctx.font = `bold 12px ${FONT.body}`;
  ctx.textAlign = 'center';
  ctx.fillText(depot.name.toUpperCase(), depot.x, depot.y - depot.radius - 10);
  ctx.fillStyle = P.cyan;
  ctx.font = `11px ${FONT.body}`;
  ctx.fillText('REFUEL', depot.x, depot.y + depot.radius + 18);
}

function drawSurveyShip(ctx, chart) {
  const P = THEME.palette;
  const ship = chart.ship;
  ctx.save();
  ctx.strokeStyle = 'rgba(92, 232, 255, 0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < ship.trail.length; i += 1) {
    const point = ship.trail[i];
    if (i === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  }
  ctx.stroke();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  ctx.scale(1.25, 1.25);
  if (chart.thrusting) {
    const flicker = 12 + 6 * Math.sin(chart.tick * 0.9);
    const flame = ctx.createLinearGradient(-10, 0, -10 - flicker, 0);
    flame.addColorStop(0, '#ffd27d');
    flame.addColorStop(0.5, P.thrust);
    flame.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-9, -5);
    ctx.lineTo(-10 - flicker, 0);
    ctx.lineTo(-9, 5);
    ctx.closePath();
    ctx.fill();
  }
  if (chart.braking) {
    ctx.fillStyle = 'rgba(255, 93, 93, 0.8)';
    ctx.beginPath();
    ctx.moveTo(16, -4);
    ctx.lineTo(24, 0);
    ctx.lineTo(16, 4);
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
  ctx.fillStyle = P.cyan;
  ctx.beginPath();
  ctx.ellipse(4, 0, 5, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#dfe9ff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(13, 0, 4.5, -Math.PI / 2.4, Math.PI / 2.4);
  ctx.stroke();
  ctx.restore();
}

function drawScanPulse(ctx, chart) {
  const tune = chart.tune;
  if (chart.scanPulse < 0) return;
  const fraction = chart.scanPulse / tune.ringSeconds;
  const radius = fraction * tune.scanRadius;
  ctx.strokeStyle = `rgba(92, 232, 255, ${(1 - fraction) * 0.9})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(chart.ship.x, chart.ship.y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = `rgba(92, 232, 255, ${(1 - fraction) * 0.4})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(chart.ship.x, chart.ship.y, radius * 0.7, 0, Math.PI * 2);
  ctx.stroke();
}

function drawNavLine(ctx, chart) {
  const P = THEME.palette;
  if (!chart.navTarget) return;
  const target = chart.systems.find((system) => system.id === chart.navTarget);
  if (!target || !target.revealed) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(92, 232, 255, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.moveTo(chart.ship.x, chart.ship.y);
  ctx.lineTo(target.x, target.y);
  ctx.stroke();
  ctx.setLineDash([]);
  const midX = (chart.ship.x + target.x) / 2;
  const midY = (chart.ship.y + target.y) / 2;
  const dist = Math.round(Math.hypot(target.x - chart.ship.x, target.y - chart.ship.y));
  ctx.font = `bold 12px ${FONT.mono}`;
  ctx.fillStyle = P.cyan;
  ctx.textAlign = 'center';
  ctx.fillText(`NAV ▸ ${target.name.toUpperCase()} — ${dist}`, midX, midY - 8);
  ctx.restore();
}

function drawSurveyRing(ctx, chart) {
  const P = THEME.palette;
  const tune = chart.tune;
  const target = chart.surveyTarget;
  if (!target) return;
  const speed = Math.hypot(chart.ship.vx, chart.ship.vy);
  const calm = speed <= tune.calmSpeed;
  ctx.save();
  ctx.strokeStyle = calm ? P.gold : P.danger;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(target.x, target.y, target.radius + 14, -Math.PI / 2, -Math.PI / 2 + target.progress * Math.PI * 2);
  ctx.stroke();
  ctx.font = `bold 13px ${FONT.body}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = calm ? P.gold : P.danger;
  const label = calm
    ? `SURVEYING ${target.name.toUpperCase()} — ${Math.round(target.progress * 100)}%`
    : 'TOO FAST — EASE OFF TO SURVEY';
  const labelWidth = ctx.measureText(label).width;
  const mapLeft = chart.map.x + labelWidth / 2 + 8;
  const mapRight = chart.map.x + chart.map.width - labelWidth / 2 - 8;
  const labelX = Math.max(mapLeft, Math.min(mapRight, target.x));
  ctx.fillText(label, labelX, target.y + target.radius + 40);
  ctx.restore();
}

function drawResourceRow(ctx, x, y, width, label, value, accent) {
  const P = THEME.palette;
  ctx.fillStyle = P.faint;
  ctx.font = `11px ${FONT.body}`;
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y);
  ctx.fillStyle = accent;
  ctx.font = `bold 20px ${FONT.mono}`;
  ctx.textAlign = 'right';
  ctx.fillText(value, x + width, y + 2);
}

function drawFuelBar(ctx, x, y, width, fuel, fuelMax) {
  const P = THEME.palette;
  const barHeight = 12;
  ctx.fillStyle = '#1a2438';
  roundRect(ctx, x, y, width, barHeight, 6);
  ctx.fill();
  const fraction = Math.max(0, Math.min(1, fuel / fuelMax));
  const color = fuel <= 25 ? P.danger : fuel <= 50 ? P.gold : P.ok;
  if (fraction > 0) {
    ctx.fillStyle = color;
    roundRect(ctx, x, y, Math.max(8, width * fraction), barHeight, 6);
    ctx.fill();
  }
  ctx.strokeStyle = P.panelLine;
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, width, barHeight, 6);
  ctx.stroke();
}

export function drawConsolePanel(ctx, chart, scanReady) {
  const P = THEME.palette;
  const tune = chart.tune;
  const { x, pad, width } = panelGeometry();
  const inner = width - pad * 2;
  ctx.fillStyle = P.panel;
  ctx.fillRect(x, 0, width, FIELD.height);
  ctx.strokeStyle = P.panelLine;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 0.5, 0);
  ctx.lineTo(x + 0.5, FIELD.height);
  ctx.stroke();
  let y = 30;
  ctx.fillStyle = P.gold;
  ctx.font = `bold 21px ${FONT.head}`;
  ctx.textAlign = 'left';
  ctx.fillText('STARFARER CHART', x + pad, y);
  y += 18;
  ctx.fillStyle = P.faint;
  ctx.font = `11px ${FONT.body}`;
  ctx.fillText(`DEEP SURVEY • SECTOR KESTREL-9 • ${chart.cfg.id}`, x + pad, y);
  y += 26;
  ctx.strokeStyle = P.panelLine;
  ctx.beginPath();
  ctx.moveTo(x + pad, y);
  ctx.lineTo(x + width - pad, y);
  ctx.stroke();
  y += 24;
  const minutes = Math.floor(chart.clock / 60);
  const seconds = Math.floor(chart.clock % 60);
  const clockText = `${minutes}:${String(seconds).padStart(2, '0')}`;
  const clockColor = chart.clock <= tune.warnSeconds ? P.danger : P.ink;
  drawResourceRow(ctx, x + pad, y, inner, 'MISSION CLOCK', clockText, clockColor);
  y += 30;
  drawResourceRow(ctx, x + pad, y, inner, 'FUEL', `${Math.ceil(chart.fuel)} / ${tune.fuelMax}`, chart.fuel <= tune.lowWarning ? P.danger : P.ink);
  y += 10;
  drawFuelBar(ctx, x + pad, y, inner, chart.fuel, tune.fuelMax);
  y += 32;
  if (chart.fuel <= tune.lowWarning) {
    const blink = Math.sin(chart.tick * 0.15) > 0;
    if (blink) {
      ctx.fillStyle = P.danger;
      ctx.font = `bold 12px ${FONT.body}`;
      ctx.textAlign = 'left';
      ctx.fillText('▲ FUEL LOW — REACH A DEPOT', x + pad, y);
    }
    y += 20;
  }
  drawResourceRow(ctx, x + pad, y, inner, 'DATA', `${chart.data}`, P.ink);
  y += 28;
  drawResourceRow(ctx, x + pad, y, inner, 'SAMPLES', `${chart.samples}`, P.ink);
  y += 28;
  const hiddenLeft = chart.systems.filter((system) => system.hidden && !system.revealed).length;
  drawResourceRow(ctx, x + pad, y, inner, 'SYSTEMS CHARTED', `${chart.chartedCount} / ${chart.systems.length}`, P.gold);
  y += 28;
  drawResourceRow(ctx, x + pad, y, inner, 'HIDDEN SIGNALS', `${hiddenLeft}`, P.anomaly);
  y += 28;
  drawResourceRow(ctx, x + pad, y, inner, 'SCORE', `${chartScore(chart)}`, P.cyan);
  y += 26;
  ctx.strokeStyle = P.panelLine;
  ctx.beginPath();
  ctx.moveTo(x + pad, y);
  ctx.lineTo(x + width - pad, y);
  ctx.stroke();
  y += 22;
  if (THEME.showShipStats) {
    const speed = Math.round(Math.hypot(chart.ship.vx, chart.ship.vy));
    ctx.fillStyle = P.faint;
    ctx.font = `11px ${FONT.body}`;
    ctx.textAlign = 'left';
    ctx.fillText('SHIP', x + pad, y);
    ctx.fillStyle = P.ink;
    ctx.font = `13px ${FONT.mono}`;
    ctx.textAlign = 'right';
    ctx.fillText(`SPD ${speed}  HDG ${Math.round(((chart.ship.angle * 180) / Math.PI + 360) % 360)}°`, x + width - pad, y);
    y += 20;
  }
  ctx.fillStyle = P.faint;
  ctx.font = `11px ${FONT.body}`;
  ctx.textAlign = 'left';
  const scanLabel = scanReady ? 'SCAN READY [SPACE]' : `SCAN CHARGING ${chart.scanCooldown.toFixed(1)}s`;
  ctx.fillText(scanLabel, x + pad, y);
  y += 24;
  ctx.fillStyle = P.ink;
  ctx.font = `bold 13px ${FONT.head}`;
  ctx.textAlign = 'left';
  ctx.fillText('DISCOVERY LOG', x + pad, y);
  y += 8;
  ctx.strokeStyle = P.panelLine;
  ctx.beginPath();
  ctx.moveTo(x + pad, y);
  ctx.lineTo(x + width - pad, y);
  ctx.stroke();
  y += 18;
  ctx.font = `13px ${FONT.body}`;
  const shown = chart.log.slice(0, THEME.logLines);
  const logTextX = x + pad + 46;
  const logMaxWidth = x + width - pad - logTextX;
  for (let i = 0; i < shown.length; i += 1) {
    const entry = shown[i];
    const entryMinutes = Math.floor(entry.tick / 3600);
    const entrySeconds = Math.floor((entry.tick % 3600) / 60);
    ctx.fillStyle = i === 0 ? P.ink : P.dim;
    ctx.textAlign = 'left';
    const stamp = `T+${entryMinutes}:${String(entrySeconds).padStart(2, '0')}`;
    ctx.fillText(stamp, x + pad, y);
    let text = entry.text;
    while (text.length > 4 && ctx.measureText(text).width > logMaxWidth) {
      text = text.slice(0, -4);
    }
    if (text !== entry.text) text = `${text.slice(0, -1)}…`;
    ctx.fillText(text, logTextX, y);
    y += 19;
  }
  const hintY = FIELD.height - 64;
  ctx.fillStyle = P.faint;
  ctx.font = `11px ${FONT.body}`;
  ctx.textAlign = 'left';
  ctx.fillText('W A S D / ARROWS fly • SPACE scan', x + pad, hintY);
  ctx.fillText('CLICK a system to set NAV • S brake', x + pad, hintY + 16);
  ctx.fillText('P pause • R restart', x + pad, hintY + 32);
  drawConsoleButtons(ctx, chart);
}

function drawConsoleButtons(ctx, chart) {
  const P = THEME.palette;
  const { x, pad, width } = panelGeometry();
  const inner = width - pad * 2;
  const buttonY = FIELD.height - 118;
  const buttonHeight = 30;
  const scanReady = chart.scanCooldown <= 0 && chart.fuel >= chart.tune.scanCost;
  ctx.fillStyle = scanReady ? '#123a4d' : '#1a2438';
  roundRect(ctx, x + pad, buttonY, inner, buttonHeight, 6);
  ctx.fill();
  ctx.strokeStyle = scanReady ? P.cyan : P.panelLine;
  ctx.lineWidth = 1.5;
  roundRect(ctx, x + pad, buttonY, inner, buttonHeight, 6);
  ctx.stroke();
  ctx.fillStyle = scanReady ? P.cyan : P.faint;
  ctx.font = `bold 14px ${FONT.body}`;
  ctx.textAlign = 'center';
  ctx.fillText(scanReady ? '◉  SCAN  [SPACE]' : '◉  SCAN CHARGING…', x + width / 2, buttonY + 20);
}

export function scanButtonRect() {
  const { x, pad, width } = panelGeometry();
  return { x: x + pad, y: FIELD.height - 118, width: width - pad * 2, height: 30 };
}

function drawTitleScreen(ctx, chart) {
  const P = THEME.palette;
  const map = chart.map;
  ctx.fillStyle = 'rgba(4, 7, 16, 0.72)';
  ctx.fillRect(map.x, 0, map.width, FIELD.height);
  const centre = map.x + map.width / 2;
  ctx.textAlign = 'center';
  ctx.fillStyle = P.gold;
  ctx.font = `bold 58px ${FONT.head}`;
  ctx.fillText('STARFARER CHART', centre, 218);
  ctx.fillStyle = P.ink;
  ctx.font = `19px ${FONT.body}`;
  ctx.fillText('A deep survey across Sector Kestrel-9', centre, 254);
  ctx.fillStyle = P.dim;
  ctx.font = `15px ${FONT.body}`;
  ctx.fillText('Fly the survey ship. Scan for hidden signals. Ease off beside a world to survey it.', centre, 300);
  ctx.fillText('Fuel and the mission clock make every route a decision — the rim systems pay the most. Run dry and emergency cells trickle back.', centre, 324);
  ctx.fillStyle = P.cyan;
  ctx.font = `bold 16px ${FONT.body}`;
  ctx.fillText('WASD / ARROWS — fly      SPACE — scan      CLICK a system — set NAV', centre, 372);
  ctx.fillStyle = P.ink;
  ctx.font = `bold 20px ${FONT.head}`;
  const blink = Math.sin(chart.tick * 0.08) > -0.2;
  if (blink) ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', centre, 424);
}

function drawPausedScreen(ctx, chart) {
  const P = THEME.palette;
  const map = chart.map;
  ctx.fillStyle = 'rgba(4, 7, 16, 0.6)';
  ctx.fillRect(map.x, 0, map.width, FIELD.height);
  const centre = map.x + map.width / 2;
  ctx.textAlign = 'center';
  ctx.fillStyle = P.ink;
  ctx.font = `bold 44px ${FONT.head}`;
  ctx.fillText('PAUSED', centre, 340);
  ctx.fillStyle = P.dim;
  ctx.font = `16px ${FONT.body}`;
  ctx.fillText('Press P or click to keep flying', centre, 376);
}

function drawOverScreen(ctx, chart) {
  const P = THEME.palette;
  const map = chart.map;
  ctx.fillStyle = 'rgba(4, 7, 16, 0.78)';
  ctx.fillRect(map.x, 0, map.width, FIELD.height);
  const boxW = 560;
  const boxH = 330;
  const boxX = map.x + (map.width - boxW) / 2;
  const boxY = 170;
  ctx.fillStyle = '#0d1526';
  roundRect(ctx, boxX, boxY, boxW, boxH, 10);
  ctx.fill();
  ctx.strokeStyle = P.gold;
  ctx.lineWidth = 2;
  roundRect(ctx, boxX, boxY, boxW, boxH, 10);
  ctx.stroke();
  const centre = map.x + map.width / 2;
  ctx.textAlign = 'center';
  ctx.fillStyle = P.gold;
  ctx.font = `bold 34px ${FONT.head}`;
  ctx.fillText(chart.won ? 'FULL CHART COMPLETE' : 'SURVEY WINDOW CLOSED', centre, boxY + 52);
  ctx.fillStyle = P.dim;
  ctx.font = `14px ${FONT.body}`;
  ctx.fillText(chart.won ? 'Every system in Sector Kestrel-9 now bears your name.' : 'The chart goes home as it stands.', centre, boxY + 80);
  const rows = [
    ['DATA GATHERED', `${chart.data}`],
    ['SAMPLES', `${chart.samples}`],
    ['SYSTEMS CHARTED', `${chart.chartedCount} / ${chart.systems.length}`],
    ['FINAL SCORE', `${chartScore(chart)}`],
  ];
  let rowY = boxY + 126;
  for (const [label, value] of rows) {
    ctx.fillStyle = P.faint;
    ctx.font = `13px ${FONT.body}`;
    ctx.textAlign = 'left';
    ctx.fillText(label, boxX + 56, rowY);
    ctx.fillStyle = P.ink;
    ctx.font = `bold 20px ${FONT.mono}`;
    ctx.textAlign = 'right';
    ctx.fillText(value, boxX + boxW - 56, rowY);
    rowY += 36;
  }
  ctx.fillStyle = P.cyan;
  ctx.font = `bold 16px ${FONT.body}`;
  ctx.textAlign = 'center';
  ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', centre, boxY + boxH - 26);
}

export function createRenderer(canvas, cfg) {
  setConsoleTheme(cfg);
  const ctx = canvas.getContext('2d');
  const P = THEME.palette;
  function draw(chart, screen) {
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, P.spaceEdge);
    gradient.addColorStop(1, P.space);
    ctx.fillStyle = gradient;
    ctx.fillRect(chart.map.x, 0, chart.map.width, FIELD.height);
    drawNebulae(ctx, chart);
    drawStarfield(ctx, chart);
    for (const depot of chart.depots) drawDepot(ctx, chart, depot);
    for (const system of chart.systems) drawSystem(ctx, chart, system);
    if (screen !== SCREEN_TITLE) {
      drawNavLine(ctx, chart);
      drawScanPulse(ctx, chart);
      drawSurveyRing(ctx, chart);
      drawSurveyShip(ctx, chart);
    } else {
      drawSurveyShip(ctx, chart);
    }
    drawConsolePanel(ctx, chart, chart.scanCooldown <= 0);
    if (screen === SCREEN_TITLE) drawTitleScreen(ctx, chart);
    if (screen === SCREEN_PAUSED) drawPausedScreen(ctx, chart);
    if (screen === SCREEN_OVER) drawOverScreen(ctx, chart);
  }
  return { draw };
}
