import { existsSync } from "node:fs";
import path from "node:path";
import { ASSETS } from "../src/lib/assets";

function collectPaths(value: unknown): string[] {
  if (typeof value === "string") {
    return [value];
  }
  if (Array.isArray(value)) {
    return value.flatMap(collectPaths);
  }
  if (value && typeof value === "object") {
    return Object.values(value).flatMap(collectPaths);
  }
  return [];
}

const publicDir = path.resolve(process.cwd(), "public");
const assetPaths = collectPaths(ASSETS);
const missing: string[] = [];

for (const assetPath of assetPaths) {
  const relativePath = assetPath.replace(/^\/+/, "");
  const fullPath = path.join(publicDir, relativePath);
  if (!existsSync(fullPath)) {
    missing.push(assetPath);
  }
}

if (missing.length > 0) {
  console.error("Missing asset files in public/:");
  for (const item of missing) {
    console.error(`  - ${item}`);
  }
  process.exit(1);
}

console.log(`All ${assetPaths.length} asset paths verified in public/.`);
