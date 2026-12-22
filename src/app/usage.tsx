import { dailyLimit, quotaTimeZone } from "../config/ai";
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
export class AnalysisError extends Error {}

export async function requestAnalysis(
  path: "/api/analyze-image" | "/api/interpret",
  body: object,
) {
  const auth = await headers();
  auth.set("Content-Type", "application/json");
  const response = await fetch(path, {
    method: "POST",
    headers: auth,
    body: JSON.stringify(body),
  });
  const result = await response.json().catch(() => null);
  const detail = { unlimited: result?.unlimited, remaining: result?.remaining };
  window.dispatchEvent(new CustomEvent("kattkoll:usage", { detail }));
  if (!response.ok && typeof result?.error === "string")
    throw new AnalysisError(result.error);
  if (!response.ok || !result) throw Error();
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
    const today = () =>
      new Date().toLocaleDateString("sv-SE", { timeZone: quotaTimeZone });
    let day = today();
    const timer = setInterval(() => {
      const next = today();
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
            : `${quota.remaining} av ${dailyLimit} gratis analyser kvar idag`}
    </p>
  );
}
