import { z } from "zod";
import { entry, profile } from "./model";
import { createClient } from "@supabase/supabase-js";

// Public browser configuration. Keep overrides paired to avoid mixing projects.
const customUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const customKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
const [url, key] =
  customUrl || customKey
    ? [customUrl, customKey]
    : [
        "https://iarnhdgavupisuvoezsx.supabase.co",
        "sb_publishable_KZSSy9lTc3-DSYBjTGynMg_AjO0JVTi",
      ];
export async function googleEnabled() {
  if (!url || !key) return false;
  try {
    const response = await fetch(url + "/auth/v1/settings", {
      headers: { apikey: key },
      cache: "no-store",
    });
    return response.ok && (await response.json()).external?.google === true;
  } catch {
    return false;
  }
}
export const db =
  typeof window !== "undefined" && url && key ? createClient(url, key) : null;
const info = z.string().max(500);
export const book = z.object({
  cat: profile.extend({
    birth: info,
    sex: info,
    allergies: info,
    conditions: info,
    medication: info,
    photo: z.union([
      z.literal(""),
      z
        .string()
        .max(180000)
        .regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/),
    ]),
  }),
  logs: entry.array(),
  notes: z.array(
    z.object({
      date: info,
      kind: info,
      text: info,
      kg: z.number().positive().optional(),
    }),
  ),
  words: z.array(
    z.object({ sound: info, meaning: info, context: info, date: info }),
  ),
});
export type Book = z.infer<typeof book>;
export const row = z.object({
  id: z.string().uuid(),
  owner_id: z.string(),
  version: z.number(),
  data: book,
});
export type Row = z.infer<typeof row>;
export function fresh(name = ""): Row {
  return {
    id: crypto.randomUUID(),
    owner_id: "",
    version: 1,
    data: {
      cat: {
        name,
        age: "",
        breed: "",
        quirks: "",
        birth: "",
        sex: "",
        allergies: "",
        conditions: "",
        medication: "",
        photo: "",
      },
      logs: [],
      notes: [],
      words: [],
    },
  };
}
export const storage = "kattkoll.books.v1";
export function guests() {
  const saved = localStorage.getItem(storage);
  if (saved) return row.array().min(1).parse(JSON.parse(saved));
  const first = fresh();
  const old = localStorage.getItem("cat");
  if (old) Object.assign(first.data.cat, profile.parse(JSON.parse(old)));
  const list = [first];
  for (const log of entry
    .array()
    .parse(JSON.parse(localStorage.getItem("logs") || "[]"))) {
    let target = list.find((r) => r.data.cat.name === log.name);
    if (!target) {
      target = fresh(log.name);
      list.push(target);
    }
    target.data.logs.push(log);
  }
  localStorage.setItem(storage, JSON.stringify(list));
  return list;
}
export function today() {
  const d = new Date();
  return new Date(+d - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
