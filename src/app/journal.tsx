import { useEffect, useState } from "react";
import { Sponsor } from "./sponsor";
import { AnalysisCard } from "./analysis-card";
import { Sparkles } from "lucide-react";
import { today, type BookProps } from "../books";
import { AnalysisError, requestAnalysis } from "./usage";

function Chart({
  items,
  unit,
  title,
}: {
  items: { date: string; value: number }[];
  unit: string;
  title: string;
}) {
  const points = items.slice(-12);
  const max = unit === "/10" ? 10 : Math.max(...points.map((p) => p.value), 1);
  const coords = points.map(({ value }, i) => [
    points.length === 1 ? 150 : 8 + (284 * i) / (points.length - 1),
    81 - (72 * value) / max,
  ]);
  return (
    <article>
      <div className="flex items-center justify-between">
        <h3>{title}</h3>
        <b>
          {points.length
            ? points.at(-1)!.value.toLocaleString("sv-SE") + unit
            : "–"}
        </b>
      </div>
      {points.length ? (
        <>
          <svg viewBox="0 0 300 90" aria-label={title} className="w-full">
            {[9, 45, 81].map((y) => (
              <path key={y} d={"M0 " + y + "h300"} stroke="#e0e9df" />
            ))}
            <polyline
              points={coords.map((c) => c.join(",")).join(" ")}
              fill="none"
              stroke="#347459"
              strokeWidth="2.5"
            />
            {coords.map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r={4} fill="#1b4332">
                <title>
                  {points[i].date} · {points[i].value}
                  {unit}
                </title>
              </circle>
            ))}
          </svg>
          <div className="flex justify-between">
            <small>{points[0].date}</small>
            <small>{points.length} mätningar</small>
            <small>{points.at(-1)?.date}</small>
          </div>
        </>
      ) : (
        <p>Inga mätningar ännu.</p>
      )}
    </article>
  );
}
export function Journal({
  children,
  ...props
}: BookProps & { children: React.ReactNode }) {
  const { record, readOnly, saving, saveBook } = props;
  const data = record.data;
  const [kind, set] = useState("Vikt"),
    [summary, show] = useState(""),
    [busy, wait] = useState(false);
  const scores = data.logs
    .map((log) => ({
      date: new Date(log.id).toLocaleDateString("sv-SE"),
      score: log.pain_stress_score,
      context: log.context,
      feedback: log.feedback,
    }))
    .reverse();
  const weights = data.notes
    .flatMap((n) => (n.kg ? [{ date: n.date, kg: n.kg }] : []))
    .reverse();
  useEffect(() => show(""), [record.version]);
  return (
    <>
      <Chart
        title="Tecken på smärta eller stress"
        unit="/10"
        items={scores.map((s) => ({ date: s.date, value: s.score }))}
      />
      <Chart
        title="Vikt"
        unit=" kg"
        items={weights.map((w) => ({ date: w.date, value: w.kg }))}
      />
      {!readOnly && (
        <>
          <article className="space-y-3">
            <h2>Ny observation</h2>
            <form
              className="grid gap-3"
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const fields = new FormData(form);
                const text = String(fields.get("text")).trim(),
                  date = String(fields.get("date"));
                if (!date || (!text && kind !== "Vikt")) return;
                const note = {
                  kind,
                  date,
                  text,
                  ...(kind === "Vikt" ? { kg: Number(fields.get("kg")) } : {}),
                };
                if (
                  await saveBook({
                    ...data,
                    notes: [note, ...data.notes].sort((a, b) =>
                      b.date.localeCompare(a.date),
                    ),
                  })
                )
                  form.reset();
              }}
            >
              <select
                aria-label="Typ av observation"
                value={kind}
                onChange={(e) => set(e.target.value)}
              >
                {["Vikt", "Beteende", "Veterinärbesök", "Anteckning"].map(
                  (k) => (
                    <option key={k}>{k}</option>
                  ),
                )}
              </select>
              <label>
                Datum
                <input
                  type="date"
                  name="date"
                  defaultValue={today()}
                  required
                  max={today()}
                />
              </label>
              {kind === "Vikt" && (
                <label>
                  Vikt i kg
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0.01"
                    step="0.01"
                    max="60"
                    name="kg"
                    required
                  />
                </label>
              )}
              <label>
                Anteckning
                <textarea
                  name="text"
                  maxLength={500}
                  required={kind !== "Vikt"}
                />
              </label>
              <button disabled={saving} className="primary">
                Spara observation
              </button>
            </form>
          </article>
          <article className="space-y-3">
            <h2>Vad har förändrats?</h2>
            {scores.length < 2 ? (
              <p>Efter två bildanalyser kan du jämföra resultaten.</p>
            ) : (
              <>
                <p>
                  Jämför upp till tio senaste poäng, situationer, återkopplingar
                  och vikter med Google Gemini. En låg poäng utesluter inte
                  smärta.
                </p>
                <button
                  disabled={busy}
                  onClick={async () => {
                    wait(true);
                    try {
                      const result = await requestAnalysis("/api/interpret", {
                        mode: "trend",
                        scores: scores.slice(-10),
                        weights: weights.slice(-10),
                      });
                      show(result.summary);
                    } catch (e) {
                      show(
                        e instanceof AnalysisError
                          ? e.message
                          : "Kunde inte jämföra just nu. Försök igen.",
                      );
                    } finally {
                      wait(false);
                    }
                  }}
                >
                  <Sparkles size={16} />
                  {busy ? "Jämför…" : "Jämför med AI"}
                </button>
                <p role="status">{summary}</p>
              </>
            )}
          </article>
        </>
      )}
      <h2 className="mt-7">Observationer</h2>
      {!data.notes.length && <p>Inga observationer ännu.</p>}
      {data.notes.map((n, i) => (
        <article key={i}>
          <small>{n.date}</small>
          <h3>
            {n.kind} {n.kg && n.kg.toLocaleString("sv-SE") + " kg"}
          </h3>
          <p>{n.text}</p>
        </article>
      ))}
      <h2 className="mt-7">Bildanalyser</h2>
      {!data.logs.length && (
        <article>Din första analys visas här när den är klar.</article>
      )}
      {data.logs.map((item) => (
        <details key={item.id}>
          <summary>
            {item.name || "Min katt"} ·{" "}
            {new Date(item.id).toLocaleString("sv-SE")} ·{" "}
            {item.pain_stress_score}/10
          </summary>
          <p>
            {item.context} {item.note}
          </p>
          <AnalysisCard {...props} item={item}>
            {children}
          </AnalysisCard>
        </details>
      ))}
      <Sponsor slot="journal" />
    </>
  );
}
