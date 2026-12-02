// Cutest Kitten Picture Showdown — entry program.
//
// Writes the shipped kitten picture to $MAKEFUN_OUTPUT_DIR/entry.png.
// The picture itself (kitten.png) was generated for this bounty: a tiny
// cream kitten frozen mid-swipe, cross-eyed at a butterfly that has
// landed on the tip of its nose, one paw raised beside its cheek in
// warm window light.
//
// Rules this program follows:
// - writes ONLY inside the output directory (the grader mounts the
//   repository read-only, so any other write would crash the run);
// - no network, no randomness, no clock: two runs are byte-identical;
// - fails loudly (non-zero exit) if the shipped image is not the
//   expected PNG, instead of emitting a bad artifact.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function fail(message: string): never {
  console.error(`entry: ${message}`);
  process.exit(1);
}

// The image ships beside this file in the repository. Resolve it
// relative to the script first so the run does not depend on the
// caller's working directory; fall back to the working directory.
function findKittenPng(): string {
  const scriptDir = dirname(fileURLToPath(import.meta.url));
  const besideScript = join(scriptDir, "kitten.png");
  if (existsSync(besideScript)) return besideScript;
  const inCwd = join(process.cwd(), "kitten.png");
  if (existsSync(inCwd)) return inCwd;
  return fail("kitten.png not found beside main.ts or in the working directory");
}

function main(): void {
  const assetPath = findKittenPng();
  const png = readFileSync(assetPath);

  for (let i = 0; i < PNG_SIGNATURE.length; i++) {
    if (png[i] !== PNG_SIGNATURE[i]) {
      fail("kitten.png does not start with the PNG signature");
    }
  }

  // The gate wants exactly 1024x1024 pixels and at most 1 MiB.
  // PNG stores width and height as big-endian uint32 in the IHDR
  // chunk, right after the signature, the chunk length and "IHDR".
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  if (width !== 1024 || height !== 1024) {
    fail(`kitten.png is ${width}x${height}, expected 1024x1024`);
  }
  if (png.length > 1_048_576) {
    fail(`kitten.png is ${png.length} bytes, over the 1 MiB gate`);
  }

  const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(join(outputDir, "entry.png"), png);
}

main();
