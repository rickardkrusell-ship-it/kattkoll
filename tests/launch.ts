import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { POST } from "../src/app/api/stats/route";
import { readBody } from "../src/app/api/read-body";

async function test() {
  const db = new PGlite();
  await db.exec(
    "create role anon;create role authenticated;create role service_role bypassrls;",
  );
  await db.exec(readFileSync("supabase/stats.sql", "utf8"));
  for (const role of ["anon", "authenticated"]) {
    await db.exec("set role " + role);
    await assert.rejects(
      db.query("select public.count_event('click:home')"),
      /permission denied/,
    );
    await assert.rejects(
      db.query("select * from public.daily_events"),
      /permission denied/,
    );
    await db.exec("reset role");
  }
  await db.exec("set role service_role");
  const origin = "https://example.org";
  const request = (event: string, source = origin) =>
    new Request(origin + "/api/stats", {
      method: "POST",
      headers: { origin: source, "X-Kattkoll-Event": event },
    });
  process.env.SUPABASE_SECRET_KEY = "test";
  process.env.KATTKOLL_STATS = "false";
  assert.equal((await POST(request("page:/"))).status, 404);
  process.env.KATTKOLL_STATS = "true";
  global.fetch = async (url, options) => {
    assert(String(url).endsWith("/rpc/count_event"));
    const data = JSON.parse(String(options?.body));
    assert.deepEqual(Object.keys(data), ["p_event"]);
    await db.query("select public.count_event($1)", [data.p_event]);
    return new Response(null, { status: 204 });
  };
  assert.equal((await POST(request("page:/?id=private"))).status, 400);
  assert.equal(
    (await POST(request("click:home", "https://other.example"))).status,
    400,
  );
  for (const name of [
    "page:/",
    "click:home",
    "click:home",
    "click:journal",
    "click:result",
  ])
    assert.equal((await POST(request(name))).status, 204);
  assert.deepEqual(
    (
      await db.query(
        "select event,total::int from public.daily_events where total>1",
      )
    ).rows,
    [{ event: "click:home", total: 2 }],
  );
  await db.close();
  const body = () => new Request(origin, { method: "POST", body: '"å"' });
  assert.equal(await readBody(body(), 4, ""), "å");
  const result = await readBody(body(), 3, "För stort");
  assert(result instanceof Response && result.status === 413);
  console.log("Launch counters, access control and request limits OK");
}
test();
