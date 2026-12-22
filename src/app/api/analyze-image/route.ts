import { readBody } from "../read-body";
import { withQuota } from "../allowance";
import { imagePrompt } from "../prompts";
import { fail, generateContent } from "../gemini";
import { z } from "zod";
import { areas, assessment, contexts, profile } from "../../../model";
const input = z.object({
  image: z
    .string()
    .max(2200000)
    .regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/),
  context: z.enum([...contexts, ""]).optional(),
  note: z.string().max(500).optional(),
  profile: profile.partial().optional(),
});
const quality = z.enum(["ok", "multiple", "sleeping", "unclear"]);
const textField = { type: "string" };
function byArea(field: object) {
  return {
    type: "object",
    properties: Object.fromEntries(areas.options.map((key) => [key, field])),
    required: areas.options,
  };
}
const responseSchema = {
  type: "object",
  properties: {
    quality: { type: "string", enum: quality.options },
    analysis: {
      type: "object",
      nullable: true,
      properties: {
        mood: textField,
        grimace_breakdown: byArea(textField),
        grimace_scores: byArea({ type: "integer", minimum: 0, maximum: 2 }),
        explanation: textField,
        tip: textField,
      },
      required: Object.keys(assessment.shape),
    },
  },
  required: ["quality", "analysis"],
};
export async function POST(request: Request) {
  const body = await readBody(request, 2300000, "Bilden är för stor.");
  if (body instanceof Response) return body;
  const parsed = input.safeParse(body);
  if (!parsed.success)
    return fail("Kontrollera uppgifterna och välj en giltig JPEG-bild.", 400);
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey)
    return fail(
      "Bildanalysen är inte aktiverad. GEMINI_API_KEY saknas på servern.",
      503,
    );
  const { image, ...details } = parsed.data;
  const [header, base64] = image.split(",");
  const mimeType = header.slice("data:".length, -";base64".length);
  return withQuota(request, async () => {
    try {
      const reply = await generateContent(
        apiKey,
        imagePrompt,
        details,
        responseSchema,
        mimeType,
        base64,
      );
      if (reply instanceof Response) return reply;
      const result = z
        .object({ quality, analysis: z.unknown() })
        .safeParse(reply.value);
      if (!result.success)
        return fail("Bildkvaliteten kunde inte kontrolleras. Försök igen.");
      const { quality: status, analysis } = result.data;
      if (status === "multiple")
        return fail(
          "Flera katter syns. Ta en ny bild på en katt i taget.",
          422,
        );
      if (status === "sleeping")
        return fail(
          "Katten verkar sömnig. Vänta tills den är vaken och ta en ny bild.",
          422,
        );
      if (status !== "ok" || analysis === null)
        return fail(
          "Alla fem områden gick inte att bedöma. Fotografera en vaken katt framifrån i bra ljus. Få med hela ansiktet, öronen och skuldrorna.",
          422,
        );

      const parsedResult = assessment.safeParse(analysis);
      if (!parsedResult.success)
        return fail("AI:n gav inte fem giltiga delbedömningar. Försök igen.");

      const data = parsedResult.data;
      const total = areas.options.reduce(
        (sum, key) => sum + data.grimace_scores[key],
        0,
      );
      if (total >= 7 && !/veterinär/i.test(data.tip))
        data.tip += " Kontakta veterinär snarast.";
      return Response.json({ ...data, pain_stress_score: total });
    } catch (error) {
      if (error instanceof Error && error.name === "TimeoutError")
        return fail("Gemini svarade inte i tid. Försök igen.", 504);
      if (error instanceof SyntaxError)
        return fail("Gemini gav ett oläsligt svar. Försök igen.", 502);
      return fail(
        "Anslutningen till Gemini misslyckades. Försök igen om en stund.",
        502,
      );
    }
  });
}
