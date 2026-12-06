import { z } from "zod";

export const CategorySchema = z.enum([
  "mechanical",
  "civil",
  "electrical",
  "electronics",
  "computer",
  "chemical",
  "aerospace",
  "materials",
  "manufacturing",
  "general",
]);

export const AnswerSchema = z.object({
  id: z.string().min(1),
  display: z.string().min(1),
  aliases: z.array(z.string().min(1)),
  familiarity: z.number().int().min(1).max(6),
  clever: z.boolean().optional(),
});

export const PromptSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  category: CategorySchema,
  zoneHint: z.number().int().min(1).max(9),
  answers: z.array(AnswerSchema).min(1),
});

export const PackSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().min(1),
  prompts: z.array(PromptSchema).min(1),
});

export type Category = z.infer<typeof CategorySchema>;
export type Answer = z.infer<typeof AnswerSchema>;
export type Prompt = z.infer<typeof PromptSchema>;
export type Pack = z.infer<typeof PackSchema>;
