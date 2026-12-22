import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { z } from "zod";
import { dailyLimit } from "../../config/ai";
import { url, key } from "../../config/supabase";

const allowance = z.object({
  accepted: z.boolean(),
  remaining: z.number().int().min(0).max(dailyLimit),
  day: z.string(),
});
const account = z.object({
  id: z.string().uuid(),
  email: z.string().optional(),
  email_confirmed_at: z.string().nullish(),
});
const normalize = (email: string) => email.trim().toLowerCase();
function json(body: object, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
async function check(request: Request, consume: boolean) {
  const auth = request.headers.get("authorization");
  if (!url || !key) throw Error();
  let identity: string;
  if (auth !== null) {
    const invalid = () =>
      json({ error: "Din inloggning har gått ut. Logga in igen." }, 401);
    if (!/^Bearer [^\s]+$/i.test(auth)) return invalid();
    const result = await fetch(url + "/auth/v1/user", {
      headers: { apikey: key, Authorization: auth },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
      redirect: "error",
    });
    if ([401, 403].includes(result.status)) return invalid();
    if (!result.ok) throw Error();
    const user = account.parse(await result.json());
    const email = normalize(user.email ?? "");
    if (
      email &&
      user.email_confirmed_at &&
      process.env.UNLIMITED_AI_EMAILS?.split(",").map(normalize).includes(email)
    ) {
      return { unlimited: true, remaining: null, accepted: true };
    }
    identity = "user:" + user.id;
  } else {
    // Trust only the proxy-managed address on Vercel. Local requests share one pool.
    const ip = process.env.VERCEL
      ? request.headers.get("x-vercel-forwarded-for")?.trim()
      : "127.0.0.1";
    if (!ip || !isIP(ip)) throw Error();
    identity = "guest:" + ip;
  }
  const secret = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!secret) throw Error();
  const bucket = createHmac("sha256", secret)
    .update("kattkoll:quota:" + identity)
    .digest("hex");
  const response = await fetch(url + "/rest/v1/rpc/ai_allowance", {
    method: "POST",
    headers: { apikey: secret, "Content-Type": "application/json" },
    body: JSON.stringify({ p_bucket: bucket, p_consume: consume }),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
    redirect: "error",
  });
  if (!response.ok) throw Error();
  return { ...allowance.parse(await response.json()), unlimited: false };
}
export async function withQuota(
  request: Request,
  run?: () => Promise<Response>,
) {
  const quota = await check(request, !!run).catch(() => null);
  if (!quota)
    return json(
      {
        error:
          "Det går inte att kontrollera dagsgränsen just nu. Försök igen senare.",
      },
      503,
    );
  if (quota instanceof Response) return quota;
  const { accepted, ...status } = quota;
  if (!run) return json(status);
  if (!accepted)
    return json(
      {
        ...status,
        error: `Du har använt dina ${dailyLimit} gratis AI-analyser för idag. Välkommen tillbaka imorgon!`,
      },
      429,
    );
  const response = await run();
  return json({ ...(await response.json()), ...status }, response.status);
}
