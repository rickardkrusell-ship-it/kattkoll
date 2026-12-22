import { readBody } from "../read-body";
import { withQuota } from "../allowance";
import { z } from "zod";
import { interpretationPrompts } from "../prompts";
import { fail, generateContent } from "../gemini";
const field = z.string().max(500);
const input = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("sound"),
    context: field,
    audio: z
      .string()
      .max(800000)
      .regex(/^UklGR[A-Za-z0-9+/]+={0,2}$/),
    dictionary: z
      .array(z.object({ sound: field, meaning: field, context: field }))
      .max(8),
  }),
  z.object({
    mode: z.literal("trend"),
    scores: z
      .array(
        z.object({
          date: field,
          score: z.number().int().min(0).max(10),
          context: field,
          feedback: z.boolean().optional(),
        }),
      )
      .min(2)
      .max(10),
    weights: z
      .array(z.object({ date: field, kg: z.number().positive() }))
      .max(10),
  }),
]);
export async function POST(request: Request) {
  const body = await readBody(request, 850000, "Klippet är för långt.");
  if (body instanceof Response) return body;
  const parsed = input.safeParse(body);
  if (!parsed.success)
    return fail("Kontrollera underlaget och försök igen.", 400);
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return fail("GEMINI_API_KEY saknas på servern.", 503);
  const data = parsed.data;
  const sound = data.mode === "sound";
  const string = { type: "string" };
  const schema = sound
    ? {
        type: "object",
        properties: {
          audible: { type: "boolean" },
          sound: string,
          meaning: string,
        },
        required: ["audible", "sound", "meaning"],
      }
    : {
        type: "object",
        properties: { summary: string },
        required: ["summary"],
      };
  return withQuota(request, async () => {
    try {
      const reply = await generateContent(
        key,
        interpretationPrompts[data.mode],
        sound ? { context: data.context, dictionary: data.dictionary } : data,
        schema,
        sound ? "audio/wav" : undefined,
        sound ? data.audio : undefined,
      );
      if (reply instanceof Response) return reply;
      if (!sound)
        return Response.json(
          z
            .object({ summary: z.string().trim().min(1).max(1200) })
            .parse(reply.value),
        );
      if (
        z.object({ audible: z.literal(false) }).safeParse(reply.value).success
      )
        return fail(
          "Inget tydligt kattljud hördes. Prova ett nytt klipp.",
          422,
        );
      return Response.json(
        z
          .object({
            audible: z.literal(true),
            sound: field.min(1),
            meaning: field.min(1),
          })
          .parse(reply.value),
      );
    } catch {
      return fail("Tolkningen kunde inte slutföras. Prova igen.");
    }
  });
}
