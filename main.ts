// NOVA DRIFT — hand-in program (make.fun program/v1).
// Copies game/ and screenshots/ from this repository into the output directory
// and writes /output/dossier.json with buildDossier from vendor/makefun-game.ts.
// Node 22, standard library only. Deterministic: two runs write the same bytes.
import { cp, mkdir, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = path.dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

// The dossier text is capped at 160 KiB of source, as the competition states.
const DOSSIER_TEXT_MAX_BYTES = 163840;

async function main() {
  // The output directory itself is a mount point the program may not remove,
  // rename or chmod: it starts empty, so clear only the entries inside it.
  await mkdir(outDir, { recursive: true });
  for (const entry of await readdir(outDir)) {
    await rm(path.join(outDir, entry), { recursive: true, force: true });
  }

  await cp(path.join(repoRoot, "game"), path.join(outDir, "game"), {
    recursive: true,
  });
  await cp(path.join(repoRoot, "screenshots"), path.join(outDir, "screenshots"), {
    recursive: true,
  });

  const dossier = await buildDossier(outDir, {
    text_max_bytes: DOSSIER_TEXT_MAX_BYTES,
  });
  await writeFile(path.join(outDir, "dossier.json"), dossier);
}

await main();
