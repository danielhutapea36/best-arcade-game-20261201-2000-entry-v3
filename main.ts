// NOVA DRIFT — hand-in program (make.fun program/v1).
// Copies game/ and screenshots/ from this repository into the output directory
// and writes /output/dossier.json with buildDossier from vendor/makefun-game.ts.
// Node 22, standard library only. Deterministic: two runs write the same bytes.
import { chmod, cp, mkdir, readdir, rm, writeFile } from "node:fs/promises";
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

  // The grader reads /output as another user, whatever the umask: every file
  // it holds must be world-readable (0644) and every directory world
  // readable and enterable (0755). The output directory itself is untouched.
  await makeWorldReadable(outDir);
}

// Set modes on everything under a directory (not the directory itself).
async function makeWorldReadable(dir: string): Promise<void> {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await chmod(p, 0o755);
      await makeWorldReadable(p);
    } else if (entry.isFile()) {
      await chmod(p, 0o644);
    }
  }
}

await main();
