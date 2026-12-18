// Emberfall — Duel of the Three Hearths: entry hand-in program.
//
// The game itself is the static site under game/ (open game/index.html via any
// static server; no network, no dependencies). This program copies game/ and
// screenshots/ beside it into the output directory — MAKEFUN_OUTPUT_DIR when
// set, otherwise /output — and writes dossier.json there with the vendored
// make.fun library, so the judge sees exactly the game that ships here.
// Running it twice produces byte-identical output.

import { chmodSync, cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: dossier text 160 KiB, at most 4 screenshots of 256 KiB,
// game/ at most 993 entries and 48 MiB with paths of at most 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const from = join(repoRoot, name);
  const to = join(outputDir, name);
  mkdirSync(to, { recursive: true });
  if (existsSync(from)) cpSync(from, to, { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
copyTree('game');
copyTree('screenshots');

try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  chmodSync(join(outputDir, 'dossier.json'), 0o644);
  console.log(`Emberfall handed in: game/, screenshots/ and dossier.json (${dossier.length} bytes) in ${outputDir}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`Emberfall hand-in refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
