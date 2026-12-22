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
const observations = z.object({
  ears: text,
  eyes: text,
  muzzle: text,
  whiskers: text,
  head_position: text,
});
export const areas = observations.keyof();
const scores = z.record(areas, z.number().int().min(0).max(2));

export const assessment = z.object({
  mood: text,
  grimace_breakdown: observations,
  grimace_scores: scores,
  explanation: text,
  tip: text,
});
export const analysis = assessment.extend({
  pain_stress_score: z.number().int().min(0).max(10),
});
export const entry = analysis.extend({
  // Older log entries have four descriptions and only a total.
  grimace_breakdown: observations.partial({ muzzle: true }),
  grimace_scores: scores.optional(),
  id: z.number(),
  name: field,
  context: field,
  note: field,
  feedback: z.boolean().optional(),
});
export type Entry = z.infer<typeof entry>;
