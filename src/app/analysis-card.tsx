import { type BookProps } from "../books";
import { areas, type Entry } from "../model";

const labels = {
  ears: "Öron",
  eyes: "Ögon",
  muzzle: "Nosparti",
  whiskers: "Morrhår",
  head_position: "Huvudposition",
};

export function AnalysisCard({
  item,
  record,
  readOnly,
  saving,
  saveBook,
  children,
}: BookProps & {
  item: Entry;
  children: React.ReactNode;
}) {
  const score = item.pain_stress_score;
  return (
    <article className="space-y-4 scroll-mt-3">
      <h2>{item.mood}</h2>
      <strong>AI:s observationspoäng · {score}/10</strong>
      <div className="flex gap-1 mt-2">
        {Array.from({ length: 10 }, (_, i) => (
          <span
            key={i}
            className={
              "h-2 flex-1 rounded " +
              (i >= score
                ? "bg-stone-200"
                : score >= 7
                  ? "bg-orange-700"
                  : "bg-emerald-700")
            }
          />
        ))}
      </div>
      <p>{item.explanation}</p>
      <h3>Inspirerad av Feline Grimace Scale</h3>
      <dl className="divide-y divide-stone-100">
        {areas.options.map(
          (key) =>
            item.grimace_breakdown[key] && (
              <div className="py-2" key={key}>
                <dt className="flex items-center justify-between gap-2 font-semibold">
                  {labels[key]}
                  {item.grimace_scores && (
                    <span className="tabular-nums">
                      {item.grimace_scores[key]}/2
                    </span>
                  )}
                </dt>
                <dd className="text-sm text-[#43594e]">
                  {item.grimace_breakdown[key]}
                </dd>
              </div>
            ),
        )}
      </dl>
      <p className="text-sm">
        Även vid låg poäng kan katten ha ont. Kontakta veterinär vid oro.
      </p>
      <p className="bg-[#ebf2e9] p-4 rounded-2xl">{item.tip}</p>
      <div className="flex gap-2 flex-wrap">
        {[true, false].map((value) => (
          <button
            disabled={saving || readOnly}
            key={String(value)}
            aria-pressed={item.feedback === value}
            onClick={() =>
              saveBook({
                ...record.data,
                logs: record.data.logs.map((row) =>
                  row.id === item.id ? { ...row, feedback: value } : row,
                ),
              })
            }
          >
            {value ? "Stämde bra" : "Nja, inte riktigt"}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-3 border-t border-stone-200 pt-3">
        {children}
      </div>
    </article>
  );
}
