import { useEffect, useRef, useState } from "react";
import { db, today, type Book, type Row } from "../books";
import { aiFetch } from "./usage";
import { wav } from "./audio";
import { Mic, Square, Sparkles } from "lucide-react";
export type Props = {
  record: Row;
  readOnly: boolean;
  saving: boolean;
  saveBook: (book: Book) => Promise<boolean>;
};
async function interpret(body: object) {
  const response = await aiFetch("/api/interpret", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = await response.json();
  if (!response.ok) throw Error(payload.error);
  return payload;
}
export function Family({ record }: Props) {
  const [people, set] = useState<{ email: string; reader_id: string }[]>([]),
    [message, notify] = useState("");
  async function refresh() {
    const { data, error } = await db!
      .from("cat_readers")
      .select("email,reader_id")
      .eq("cat_id", record.id);
    if (error) notify("Kunde inte läsa delningar.");
    else set(data);
  }
  useEffect(() => {
    if (record.owner_id) refresh();
  }, [record.id]);
  return (
    <article className="space-y-3">
      <h2>Familjedelning</h2>
      {!record.owner_id ? (
        <p>Logga in och kopiera gästprofilen för att dela den.</p>
      ) : (
        <>
          <p>
            Personen måste redan ha loggat in med en bekräftad e-postadress. Du
            delar hela profilen, även mediciner, loggbok och ordbok, med
            läsbehörighet. Inget mejl skickas.
          </p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const recipient = String(new FormData(form).get("email")).trim();
              if (
                !confirm(
                  "Ge " +
                    recipient +
                    " läsbehörighet till hela profilen för " +
                    record.data.cat.name +
                    "?",
                )
              )
                return;
              const { data, error } = await db!.rpc("share_cat", {
                book_id: record.id,
                recipient,
              });
              if (error || !data)
                notify(
                  "Kunde inte dela. Kontrollera adressen och befintliga delningar.",
                );
              else {
                form.reset();
                notify("Delningen är aktiv.");
                refresh();
              }
            }}
          >
            <label>
              Familjemedlemmens e-post
              <input type="email" name="email" required />
            </label>
            <button className="mt-2">Dela med familjen</button>
          </form>
          {people.map((person) => (
            <div key={person.reader_id}>
              {person.email}
              <button
                onClick={async () => {
                  const { error } = await db!
                    .from("cat_readers")
                    .delete()
                    .eq("cat_id", record.id)
                    .eq("reader_id", person.reader_id);
                  notify(
                    error
                      ? "Kunde inte avsluta delningen."
                      : "Delningen är avslutad.",
                  );
                  refresh();
                }}
              >
                Sluta dela
              </button>
            </div>
          ))}
          <p role="status">{message}</p>
        </>
      )}
    </article>
  );
}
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
export function Journal({ record, readOnly, saving, saveBook }: Props) {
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
                      show(
                        (
                          await interpret({
                            mode: "trend",
                            scores: scores.slice(-10),
                            weights: weights.slice(-10),
                          })
                        ).summary,
                      );
                    } catch (e) {
                      show(
                        e instanceof Error &&
                          e.message.startsWith("Du har använt")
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
    </>
  );
}
export function Dialect({ record, readOnly, saving, saveBook }: Props) {
  const data = record.data;
  const [sound, setSound] = useState(""),
    [meaning, setMeaning] = useState(""),
    [context, setContext] = useState(""),
    [error, warn] = useState("");
  const [clip, setClip] = useState<Blob>(),
    [url, preview] = useState(""),
    [recording, setRecording] = useState(false),
    [busy, wait] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null),
    alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      recorder.current?.stream.getTracks().forEach((t) => t.stop());
    };
  }, []);
  useEffect(() => {
    const src = clip ? URL.createObjectURL(clip) : "";
    preview(src);
    return () => URL.revokeObjectURL(src);
  }, [clip]);
  async function start() {
    warn("");
    wait(true);
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const rec = new MediaRecorder(stream);
      recorder.current = rec;
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = () => {
        rec.stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        setClip(new Blob(chunks, { type: rec.mimeType }));
      };
      rec.start();
      setRecording(true);
      setClip(undefined);
      setTimeout(() => {
        if (rec.state === "recording") rec.stop();
      }, 15000);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      warn("Kunde inte spela in. Tillåt mikrofonen eller välj en ljudfil.");
    } finally {
      wait(false);
    }
  }
  return (
    <>
      {!readOnly && (
        <article className="space-y-4">
          <h2>Vad betyder ljudet?</h2>
          <p>
            Spela in upp till 15 sekunder eller skriv in ljudet själv. Undvik
            att spela in samtal.
          </p>
          <button
            disabled={busy}
            onClick={() => (recording ? recorder.current?.stop() : start())}
          >
            {recording ? (
              <>
                <Square size={16} />
                Stoppa inspelning
              </>
            ) : (
              <>
                <Mic size={16} />
                Spela in mjau
              </>
            )}
          </button>
          <fieldset
            disabled={busy || recording || saving}
            className="grid gap-3"
          >
            <label className="cursor-pointer underline">
              Välj ljudfil
              <input
                className="sr-only"
                type="file"
                accept="audio/*"
                onChange={(e) => {
                  setClip(e.target.files?.[0]);
                  e.target.value = "";
                  warn("");
                }}
              />
            </label>
            {url && <audio controls src={url} />}
            <label>
              Situation
              <input
                maxLength={500}
                value={context}
                onChange={(e) => setContext(e.target.value)}
                placeholder="Vid dörren före frukost"
              />
            </label>
            {clip && (
              <>
                <small>
                  Vid tolkning skickas klippet, situationen och de åtta senaste
                  orden till Google Gemini. Förslaget är en gissning. Bara text
                  sparas i ordboken.
                </small>
                <button
                  onClick={async () => {
                    wait(true);
                    warn("");
                    try {
                      const audio = await wav(clip).catch(() => {
                        throw Error(
                          "Välj ett spelbart ljudklipp på högst 15 sekunder.",
                        );
                      });
                      const result = await interpret({
                        mode: "sound",
                        audio,
                        context,
                        dictionary: data.words.slice(0, 8),
                      });
                      setSound(result.sound);
                      setMeaning(result.meaning);
                    } catch (e) {
                      warn(
                        e instanceof Error &&
                          /^(Du har använt|Gemini|Inget|Välj|Tolkningen|Analysgränsen)/.test(
                            e.message,
                          )
                          ? e.message
                          : "Kunde inte tolka ljudet. Prova igen.",
                      );
                    } finally {
                      wait(false);
                    }
                  }}
                >
                  {busy ? "Tolkar…" : "Tolka ljud med AI"}
                </button>
              </>
            )}
            <label>
              Ljud
              <input
                maxLength={500}
                value={sound}
                onChange={(e) => setSound(e.target.value)}
                placeholder="Två korta mjau"
              />
            </label>
            <label>
              Min tolkning
              <textarea
                maxLength={500}
                value={meaning}
                onChange={(e) => setMeaning(e.target.value)}
              />
            </label>
            <button
              className="primary"
              disabled={!sound.trim() || !meaning.trim()}
              onClick={async () => {
                if (
                  await saveBook({
                    ...data,
                    words: [
                      { sound, meaning, context, date: today() },
                      ...data.words,
                    ],
                  })
                ) {
                  setSound("");
                  setMeaning("");
                  setContext("");
                  setClip(undefined);
                  warn("");
                }
              }}
            >
              Spara i ordboken
            </button>
          </fieldset>
          {error && <p role="alert">{error}</p>}
        </article>
      )}
      <h2 className="mt-7">Ordbok · {data.words.length}</h2>
      {data.words.map((word, i) => (
        <article key={i}>
          <small>
            {word.date} · {word.context}
          </small>
          <h3>{word.sound}</h3>
          <p>{word.meaning}</p>
        </article>
      ))}
    </>
  );
}
