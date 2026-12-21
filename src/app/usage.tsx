import { useEffect, useState } from "react";
import { db } from "../books";
type Status = { unlimited: boolean; remaining: number | null };
async function headers() {
  const session = db ? await db.auth.getSession() : null;
  if (session?.error) throw Error();
  const token = session?.data.session?.access_token;
  const headers = new Headers();
  if (token) headers.set("Authorization", "Bearer " + token);
  return headers;
}
export async function aiFetch(path: string, options: RequestInit) {
  const auth = await headers();
  auth.set("Content-Type", "application/json");
  const result = await fetch(path, { ...options, headers: auth });
  const status = await result
    .clone()
    .json()
    .catch(() => null);
  window.dispatchEvent(new CustomEvent("kattkoll:usage", { detail: status }));
  return result;
}
export function Usage() {
  const [quota, set] = useState<Status | null>();
  useEffect(() => {
    let sequence = 0;
    async function refresh() {
      const current = ++sequence;
      try {
        const response = await fetch("/api/quota", {
          headers: await headers(),
          cache: "no-store",
        });
        const value = await response.json();
        if (sequence === current) set(response.ok ? value : null);
      } catch {
        if (sequence === current) set(null);
      }
    }
    function update(event: Event) {
      const value = (event as CustomEvent).detail;
      if (typeof value?.unlimited === "boolean") {
        sequence++;
        set(value);
      } else refresh();
    }
    let day = new Date().toLocaleDateString("sv-SE", {
      timeZone: "Europe/Stockholm",
    });
    const timer = setInterval(() => {
      const next = new Date().toLocaleDateString("sv-SE", {
        timeZone: "Europe/Stockholm",
      });
      if (next !== day) {
        day = next;
        refresh();
      }
    }, 15000);
    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("kattkoll:usage", update);
    return () => {
      sequence++;
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("kattkoll:usage", update);
    };
  }, []);
  return (
    <p role="status" className="mb-3 text-sm font-medium">
      {quota === undefined
        ? "Hämtar dagsgräns…"
        : !quota
          ? "Dagsgränsen kunde inte hämtas."
          : quota.unlimited
            ? "Obegränsade analyser"
            : quota.remaining + " av 3 gratis analyser kvar idag"}
    </p>
  );
}
