// Starfarer Chart — hand-in program. Copies the playable game and the four
// screenshots into /output and writes /output/dossier.json through the kit
// shim, so the submitted bundle plays exactly the game that was staged and
// captured. Node 22, standard library only, no network. The shipped
// configuration is the duel winner (V6 Cartographer, 2D): the game defaults
// to it with no URL parameters, and the other nineteen presets stay playable
// through ?variant=N&mode=2d|3d.
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const ROOT = dirname(fileURLToPath(import.meta.url));
const OUT = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const GAME_FILES = ['index.html', 'src/config.js', 'src/input.js', 'src/main.js', 'src/random.js', 'src/render.js', 'src/render3d.js', 'src/shots.js', 'src/variants.js', 'src/world.js'];
const SCREENSHOTS = ['1-cover.jpg', '2-scan.jpg', '3-survey.jpg', '4-finale.jpg'];
const SCREENSHOT_CAP = 262144;

// The scorer's own caps (RULES.txt / reference/gate.json): only text_max_bytes
// shapes the dossier bytes; the rest refuse an entry the scorer would refuse.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message) {
  console.error(`starfarer-chart: ${message}`);
  process.exit(1);
}

async function copyGameFiles() {
  await mkdir(join(OUT, 'game', 'src'), { recursive: true });
  for (const file of GAME_FILES) {
    await cp(join(ROOT, 'game', file), join(OUT, 'game', file));
  }
}

async function copyScreenshots() {
  await mkdir(join(OUT, 'screenshots'), { recursive: true });
  for (const file of SCREENSHOTS) {
    let bytes;
    try {
      bytes = await readFile(join(ROOT, 'screenshots', file));
    } catch {
      fail(`missing screenshot screenshots/${file}`);
    }
    if (bytes.length > SCREENSHOT_CAP) fail(`screenshot ${file} is ${bytes.length} bytes, over the 256 KiB cap`);
    await writeFile(join(OUT, 'screenshots', file), bytes);
  }
}

async function main() {
  await mkdir(OUT, { recursive: true });
  await copyGameFiles();
  await copyScreenshots();
  let dossierText;
  try {
    dossierText = buildDossier(OUT, CAPS);
  } catch (error) {
    if (error instanceof DossierError) fail(`dossier refused: ${error.message}`);
    throw error;
  }
  await writeFile(join(OUT, 'dossier.json'), dossierText);
  const dossierSha = createHash('sha256').update(dossierText).digest('hex');
  console.log(`starfarer-chart: wrote ${GAME_FILES.length} game files, ${SCREENSHOTS.length} screenshots, dossier sha256 ${dossierSha}`);
}

main().catch((error) => fail(error.message));
