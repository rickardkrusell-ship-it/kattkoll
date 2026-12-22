import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import assert from "node:assert/strict";
import { dailyLimit, primaryModel } from "../src/config/ai";
import { POST as image } from "../src/app/api/analyze-image/route";
import { POST as interpret } from "../src/app/api/interpret/route";
import { GET as status } from "../src/app/api/quota/route";

async function test() {
  const pg = new PGlite();
  await pg.exec(
    "create role anon;create role authenticated;create role service_role bypassrls;",
  );
  await pg.exec(fs.readFileSync("supabase/quota.sql", "utf8"));
  for (const role of ["anon", "authenticated"]) {
    await pg.exec("set role " + role);
    await assert.rejects(
      pg.query("select public.ai_allowance('a',true)"),
      /permission denied/,
    );
    await pg.exec("reset role");
  }
  await pg.exec(
    "set role service_role;insert into public.ai_quota values ((now() at time zone 'Europe/Stockholm')::date-1,'old',3)",
  );
  Object.assign(process.env, {
    VERCEL: "1",
    UNLIMITED_AI_EMAILS: " , cat@example.org, OWNER@example.org ",
    GEMINI_API_KEY: "test",
    SUPABASE_SECRET_KEY: "test",
  });
  let calls = 0,
    checks = 0;
  let quality = "ok";
  const scores = { ears: 0, eyes: 2, muzzle: 1, whiskers: 1, head_position: 0 };
  global.fetch = async (url, options) => {
    const endpoint = String(url);
    if (endpoint.endsWith("/auth/v1/user")) {
      const token = new Headers(options?.headers).get("authorization");
      if (token === "Bearer expired") return Response.json({}, { status: 401 });
      return Response.json({
        id: "c53de466-a5dd-4b99-81af-222f982ad29d",
        email:
          token === "Bearer normal"
            ? "user@example.org"
            : " Owner@example.org ",
        email_confirmed_at:
          token === "Bearer unconfirmed" ? null : new Date().toISOString(),
      });
    }
    if (endpoint.endsWith("/rpc/ai_allowance")) {
      checks++;
      const { p_bucket, p_consume } = JSON.parse(String(options?.body));
      assert.match(p_bucket, /^[0-9a-f]{64}$/);
      const r = await pg.query<{ value: unknown }>(
        "select public.ai_allowance($1,$2) as value",
        [p_bucket, p_consume],
      );
      return Response.json(r.rows[0].value);
    }
    assert(endpoint.startsWith("https://generativelanguage.googleapis.com/"));
    assert(endpoint.endsWith("/" + primaryModel + ":generateContent"));
    assert.equal(options?.redirect, "error");
    calls++;
    const analysis = {
      mood: "Lugn",
      pain_stress_score: 10, // Ignore any total supplied by the model.
      grimace_scores: scores,
      grimace_breakdown: {
        ears: "A",
        eyes: "B",
        muzzle: "E",
        whiskers: "C",
        head_position: "D",
      },
      explanation: "Test",
      tip: "Test",
    };
    const text = JSON.stringify({
      quality,
      analysis,
      audible: true,
      sound: "Mjau",
      meaning: "Lek",
      summary: "Test",
    });
    return Response.json({ candidates: [{ content: { parts: [{ text }] } }] });
  };
  function request(token = "", data?: object, ip = "192.0.2.1") {
    return new Request("https://example.org", {
      headers: {
        "x-vercel-forwarded-for": ip,
        ...(token ? { authorization: "Bearer " + token } : {}),
      },
      method: data ? "POST" : "GET",
      body: JSON.stringify(data),
    });
  }
  const pic = {
    image: "data:image/jpeg;base64,/9j/AAAA",
    email: "owner@example.org",
    unlimited: true,
  };
  const sound = {
    mode: "sound",
    audio: "UklGRg==",
    context: "",
    dictionary: [],
  };
  const trend = {
    mode: "trend",
    weights: [],
    scores: [1, 2].map((score) => ({ date: "2026-01-01", score, context: "" })),
  };
  assert.equal((await image(request("", {}))).status, 400);
  assert.equal((await (await status(request())).json()).remaining, dailyLimit);
  const result = await (await image(request("", pic))).json();
  assert.equal(result.remaining, 2);
  assert.equal(result.pain_stress_score, 4);
  assert.deepEqual(result.grimace_scores, scores);
  assert.equal(
    (await (await interpret(request("", sound))).json()).remaining,
    1,
  );
  assert.equal(
    (await (await interpret(request("", trend))).json()).remaining,
    0,
  );
  const denied = await image(request("", pic));
  assert.equal(denied.status, 429);
  assert.equal(
    (await denied.json()).error,
    "Du har använt dina 3 gratis AI-analyser för idag. Välkommen tillbaka imorgon!",
  );
  assert.equal(calls, 3);
  assert.equal(
    (await (await status(request("", undefined, "192.0.2.2"))).json())
      .remaining,
    3,
  );
  const batch = await Promise.all(
    Array.from({ length: 8 }, (_, i) =>
      interpret(request("normal", sound, "192.0.2." + (i + 1))),
    ),
  );
  assert.equal(batch.filter((r) => r.status === 200).length, 3);
  assert.equal(batch.filter((r) => r.status === 429).length, 5);
  assert.equal(calls, 6);
  assert.equal((await status(request("expired"))).status, 401);
  assert.equal(
    (await (await status(request("unconfirmed"))).json()).unlimited,
    false,
  );
  const before = checks;
  for (const result of [
    await status(request("owner")),
    await image(request("owner", pic)),
    await interpret(request("owner", sound)),
  ]) {
    assert.equal((await result.json()).unlimited, true);
  }
  assert.equal(checks, before);
  assert.equal(
    (await pg.query("select * from public.ai_quota where bucket='old'")).rows
      .length,
    0,
  );
  delete process.env.SUPABASE_SECRET_KEY;
  assert.equal((await image(request("", pic))).status, 503);
  assert.equal(calls, 8);
  for (quality of ["sleeping", "multiple", "unclear"]) {
    const rejected = await image(request("owner", pic));
    assert.equal(rejected.status, 422);
    assert.equal((await rejected.json()).pain_stress_score, undefined);
  }
  quality = "ok";
  scores.muzzle = 3;
  assert.equal((await image(request("owner", pic))).status, 502);
  await pg.close();
  console.log("Quota checks passed");
}
test().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
