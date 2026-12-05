import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { normalise } from "../src/lib/scoring/normalise";
import { PackSchema, type Pack } from "../src/lib/scoring/schema";

const MIN_ANSWERS_PER_PROMPT = 35;

export interface PackSummary {
  file: string;
  id: string;
  name: string;
  promptCount: number;
  answerCount: number;
}

function validateSinglePack(file: string, raw: unknown): PackSummary {
  const pack: Pack = PackSchema.parse(raw);
  const promptIds = new Set<string>();
  let totalAnswers = 0;

  for (const prompt of pack.prompts) {
    if (promptIds.has(prompt.id)) {
      throw new Error(`${file}: duplicate prompt id "${prompt.id}"`);
    }
    promptIds.add(prompt.id);

    if (prompt.answers.length < MIN_ANSWERS_PER_PROMPT) {
      throw new Error(
        `${file} (${prompt.id}): has ${prompt.answers.length} answers, minimum is ${MIN_ANSWERS_PER_PROMPT}`
      );
    }

    const answerIds = new Set<string>();
    const seenKeys = new Map<string, string>();

    for (const answer of prompt.answers) {
      if (answerIds.has(answer.id)) {
        throw new Error(
          `${file} (${prompt.id}): duplicate answer id "${answer.id}"`
        );
      }
      answerIds.add(answer.id);

      if (answer.familiarity < 1 || answer.familiarity > 6) {
        throw new Error(
          `${file} (${prompt.id}/${answer.id}): invalid familiarity ${answer.familiarity}`
        );
      }

      const keys = new Set<string>([
        normalise(answer.display),
        ...answer.aliases.map((a) => normalise(a)),
      ]);

      for (const key of keys) {
        if (!key) continue;
        const owner = seenKeys.get(key);
        if (owner && owner !== answer.id) {
          throw new Error(
            `${file} (${prompt.id}): normalised term "${key}" shared by "${owner}" and "${answer.id}"`
          );
        }
        seenKeys.set(key, answer.id);
      }
    }

    totalAnswers += prompt.answers.length;
  }

  return {
    file,
    id: pack.id,
    name: pack.name,
    promptCount: pack.prompts.length,
    answerCount: totalAnswers,
  };
}

function main(): void {
  const packsDir = path.resolve(process.cwd(), "data/packs");
  const files = readdirSync(packsDir)
    .filter((f) => f.endsWith(".json"))
    .sort();

  if (files.length === 0) {
    throw new Error("No JSON packs found in data/packs/");
  }

  const summaries: PackSummary[] = [];

  for (const file of files) {
    const content = readFileSync(path.join(packsDir, file), "utf8");
    const parsed = JSON.parse(content) as unknown;
    summaries.push(validateSinglePack(file, parsed));
  }

  console.log("Pack validation passed:");
  for (const summary of summaries) {
    console.log(
      `  - ${summary.name} (${summary.file}): ${summary.promptCount} prompts, ${summary.answerCount} answers`
    );
  }
}

main();
