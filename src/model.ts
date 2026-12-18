import { z } from "zod";
export const contexts = [
  "Vid matskålen",
  "Vid dörren",
  "Soffan/vilar",
  "Gömmer sig",
  "Lekfull",
  "Mitt i natten",
] as const;
const field = z.string().max(500);
export const profile = z.object({
  name: field,
  age: field,
  breed: field,
  quirks: field,
});
const text = z.string().trim().min(1).max(1200);
export const analysis = z.object({
  mood: text,
  pain_stress_score: z.number().int().min(0).max(10),
  grimace_breakdown: z.object({
    ears: text,
    eyes: text,
    whiskers: text,
    head_position: text,
  }),
  explanation: text,
  tip: text,
});
export const entry = analysis.extend({
  id: z.number(),
  name: field,
  context: field,
  note: field,
  feedback: z.boolean().optional(),
});
export type Entry = z.infer<typeof entry>;
