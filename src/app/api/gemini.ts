import { primaryModel, fallbackModels } from "../../config/ai";

export function fail(error: string, status = 502) {
  return Response.json({ error }, { status });
}
export async function generateContent(
  apiKey: string,
  system: string,
  details: unknown,
  responseSchema: object,
  mimeType?: string,
  base64?: string,
): Promise<Response | { value: unknown }> {
  const endpoint = "https://generativelanguage.googleapis.com/v1beta";
  const options = {
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(45000),
  } satisfies RequestInit;
  const generate = (model: string) =>
    fetch(`${endpoint}/models/${model}:generateContent`, {
      ...options,
      method: "POST",
      body: JSON.stringify({
        system_instruction: { parts: [{ text: system }] },
        contents: [
          {
            role: "user",
            parts: [
              { text: JSON.stringify(details) },
              ...(base64
                ? [{ inline_data: { mime_type: mimeType, data: base64 } }]
                : []),
            ],
          },
        ],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema,
        },
      }),
    });
  let response = await generate(primaryModel);
  if (response.status === 404) {
    // Only retry a missing model, never a quota or authorization failure.
    const listing = await fetch(`${endpoint}/models?pageSize=1000`, options);
    if (listing.ok) {
      const {
        models = [],
      }: {
        models?: { name: string; supportedGenerationMethods?: string[] }[];
      } = await listing.json();
      const replacement = fallbackModels.find((id) =>
        models.some(
          (model) =>
            model.name === "models/" + id &&
            model.supportedGenerationMethods?.includes("generateContent"),
        ),
      );
      if (!replacement)
        return fail(
          "Google listar ingen kompatibel reservmodell för den här API-nyckeln. Kontrollera projektets modellåtkomst i Google AI Studio.",
          502,
        );
      response = await generate(replacement);
    } else {
      response = listing;
    }
  }
  if (response.status === 429)
    return fail("Analysgränsen är nådd. Försök igen senare.", 429);
  if (response.status === 404)
    return fail(
      "Gemini-modellen är inte tillgänglig. Kontrollera modellnamn och åtkomst.",
      502,
    );
  if (response.status >= 500)
    return fail(
      "Gemini är tillfälligt otillgängligt. Försök igen senare.",
      503,
    );
  const payload = await response.json().catch(() => null);
  if (
    response.status === 401 ||
    response.status === 403 ||
    payload?.error?.details?.some(
      (detail: { reason?: string }) => detail.reason === "API_KEY_INVALID",
    )
  )
    return fail(
      "Kontrollera serverns Gemini-nyckel och dess behörigheter.",
      502,
    );
  if (!response.ok)
    return fail(
      "Gemini avvisade anropet (HTTP " +
        response.status +
        "). Kontrollera API-inställningarna i Google AI Studio.",
      502,
    );
  const candidate = payload?.candidates?.[0];
  if (
    payload?.promptFeedback?.blockReason ||
    candidate?.finishReason === "SAFETY"
  )
    return fail(
      "Gemini blockerade analysen. Prova med ett annat underlag.",
      422,
    );
  if (!candidate?.content?.parts?.length)
    return fail("Gemini gav inget analyssvar. Prova igen.", 502);
  const parts: { text?: string; thought?: boolean }[] = candidate.content.parts;
  const result = JSON.parse(
    parts
      .filter((part) => !part.thought)
      .map((part) => part.text)
      .join(""),
  );
  return { value: result };
}
