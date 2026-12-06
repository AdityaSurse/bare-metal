import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type { PublicPrompt } from "@/lib/api/types";
import {
  PackSchema,
  mulberry32,
  pickDailyPrompts,
  type Pack,
  type Prompt,
} from "@/lib/scoring";

let cachedPacks: Pack[] | null = null;
let cachedPromptMap: Map<string, Prompt> | null = null;

function loadPacksFromDisk(): Pack[] {
  const packsDir = path.resolve(process.cwd(), "data/packs");
  const files = readdirSync(packsDir)
    .filter((f) => f.endsWith(".json") && !f.includes(" "))
    .sort();

  const seenIds = new Set<string>();
  const loaded: Pack[] = [];
  for (const file of files) {
    const raw = readFileSync(path.join(packsDir, file), "utf8");
    const parsed = PackSchema.parse(JSON.parse(raw));
    if (!seenIds.has(parsed.id)) {
      seenIds.add(parsed.id);
      loaded.push(parsed);
    }
  }
  return loaded;
}

export function getAllPacks(): Pack[] {
  if (!cachedPacks) {
    cachedPacks = loadPacksFromDisk();
    cachedPromptMap = new Map<string, Prompt>();
    for (const pack of cachedPacks) {
      for (const prompt of pack.prompts) {
        if (!cachedPromptMap.has(prompt.id)) {
          cachedPromptMap.set(prompt.id, prompt);
        }
      }
    }
  }
  return cachedPacks;
}

export function getPromptMap(): Map<string, Prompt> {
  if (!cachedPromptMap) {
    getAllPacks();
  }
  return cachedPromptMap!;
}

export function toPublicPrompt(prompt: Prompt, slot: number): PublicPrompt {
  return {
    slot,
    id: prompt.id,
    text: prompt.text,
    category: prompt.category,
  };
}

export function getDailyPromptSet(dailyNum: number): Prompt[] {
  const corePacks = getAllPacks().filter((p) => p.id === "core");
  const map = getPromptMap();
  const ids = pickDailyPrompts(dailyNum, corePacks);
  return ids.map((id) => {
    const prompt = map.get(id);
    if (!prompt) {
      throw new Error(`Prompt ${id} missing from loaded packs`);
    }
    return prompt;
  });
}

export function getPackById(packId: string): Pack | undefined {
  return getAllPacks().find((p) => p.id === packId);
}

export function getUnlimitedPromptSet(seed: number, packId?: string): Prompt[] {
  let pool: Prompt[];
  if (packId) {
    const pack = getPackById(packId);
    if (!pack) {
      return [];
    }
    pool = [...pack.prompts];
  } else {
    pool = Array.from(getPromptMap().values());
  }

  const rng = mulberry32(seed >>> 0);
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, 7);
}

const LAUNCH_UTC_DAY = Date.UTC(2026, 11, 5);
const MS_PER_DAY = 86_400_000;

export function dateStringForDailyNumber(num: number): string {
  return new Date(LAUNCH_UTC_DAY + (num - 1) * MS_PER_DAY)
    .toISOString()
    .slice(0, 10);
}
