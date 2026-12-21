import { articles } from "../../../config/articles";
import { infoSlugs } from "../../../config/site";
import { sponsors } from "../../../config/sponsors";
import { url } from "../../../config/supabase";

const events = new Set([
  ...["", ...articles.map((a) => a.slug), ...infoSlugs].map(
    (path) => "page:/" + path,
  ),
  ...Object.keys(sponsors).map((slot) => "click:" + slot),
]);
export async function POST(request: Request) {
  const secret = process.env.SUPABASE_SECRET_KEY?.trim();
  if (process.env.KATTKOLL_STATS !== "true" || !url || !secret)
    return new Response(null, { status: 404 });
  const event = request.headers.get("X-Kattkoll-Event");
  if (
    !event ||
    !events.has(event) ||
    Number(request.headers.get("content-length")) > 0 ||
    request.headers.has("transfer-encoding") ||
    request.headers.get("origin") !== new URL(request.url).origin
  )
    return new Response(null, { status: 400 });
  const result = await fetch(url + "/rest/v1/rpc/count_event", {
    method: "POST",
    headers: { apikey: secret, "Content-Type": "application/json" },
    body: JSON.stringify({ p_event: event }),
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(3000),
  }).catch(() => null);
  return new Response(null, { status: result?.ok ? 204 : 503 });
}
