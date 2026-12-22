import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import assert from "node:assert/strict";
const pg = new PGlite(),
  id = (n) => "00000000-0000-4000-8000-00000000000" + n;
await pg.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key,email text,email_confirmed_at timestamp,deleted_at timestamp);
create function auth.uid() returns uuid language sql as $$ select current_setting('test.uid')::uuid $$;
grant usage on schema auth to authenticated;
insert into auth.users values ${[1, 2, 3].map((n) => "('" + id(n) + "','" + n + "@test.se',now(),null)").join(",")};`);
await pg.exec(fs.readFileSync("supabase/family.sql", "utf8"));
const login = (n) =>
  pg.exec("set role authenticated;set test.uid='" + id(n) + "'");
const query = async (sql) => (await pg.query(sql)).rows;
const list = () => query("select id from cat_books");
await pg.exec("set role anon");
await assert.rejects(list(), /permission denied/);
await pg.exec("reset role");
await login(1);
await pg.exec(
  `insert into cat_books(id,data) values ('${id(4)}','{}'),('${id(5)}','{}')`,
);
assert.equal((await list()).length, 2);
const share = async (n) =>
  (await query(`select share_cat('${id(4)}','${n}@test.se') ok`))[0].ok;
assert(await share(2));
await login(2);
assert.deepEqual(await list(), [{ id: id(4) }]);
assert.equal(
  (await pg.query("update cat_books set version=2")).affectedRows,
  0,
);
assert(!(await share(3)));
await assert.rejects(
  pg.query(`insert into cat_books(owner_id,data) values ('${id(1)}','{}')`),
  /row-level security/,
);
await assert.rejects(
  pg.query(`update cat_books set owner_id='${id(2)}'`),
  /permission denied/,
);
await login(3);
assert.equal((await list()).length, 0);
await login(1);
await pg.exec("delete from cat_readers");
await login(2);
assert.equal((await list()).length, 0);
console.log("RLS OK");
await pg.close();
