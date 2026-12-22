import { cp, mkdir, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const dist = join(root, "dist");
const entries = [
  "index.html",
  "app.js",
  "card-utils.mjs",
  "styles.css",
  "art",
  "brands",
  ...(process.argv[1]?.endsWith("build-extension.mjs") ? [] : ["fonts"]),
  "icons",
  "textures"
];

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

for (const entry of entries) {
  await cp(join(root, entry), join(dist, entry), { recursive: true });
}

console.log(`Built ${entries.length} entries into ${dist}`);
