"use client";
import { useEffect, useState } from "react";
import {
  Cat,
  ScanFace,
  AudioLines,
  BookOpen,
  Camera,
  Sparkles,
  LoaderCircle,
  DoorOpen,
  Sofa,
  Moon,
  Soup,
  PawPrint,
  Box,
  Volleyball,
  CircleHelp,
} from "lucide-react";
import { contexts, profile, entry, analysis, type Entry } from "../model";
const tabs = ["Analysera", "Dialekt", "Loggbok", "Min Katt"];
const icons = [ScanFace, AudioLines, BookOpen, Cat];
const situations = [Soup, DoorOpen, Sofa, Box, Volleyball, Moon];
const fields = {
  name: "Namn",
  age: "Ålder",
  breed: "Ras",
  quirks: "Egenheter",
};
const labels = {
  ears: "Öron",
  eyes: "Ögon",
  whiskers: "Morrhår",
  head_position: "Huvudposition",
};
async function compress(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(
      1,
      1024 / Math.max(img.naturalWidth, img.naturalHeight),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.8);
  } finally {
    URL.revokeObjectURL(url);
  }
}
export default function Home() {
  const [tab, setTab] = useState(0),
    [cat, setCat] = useState({ name: "", age: "", breed: "", quirks: "" });
  const [logs, setLogs] = useState<Entry[]>([]),
    [current, setCurrent] = useState<number>();
  const [image, setImage] = useState(""),
    [context, setContext] = useState(""),
    [note, setNote] = useState("");
  const [busy, setBusy] = useState(""),
    [error, setError] = useState(""),
    [warning, setWarning] = useState("");
  const result = logs.find((item) => item.id === current);
  useEffect(() => {
    try {
      setCat(
        profile.parse(
          JSON.parse(localStorage.getItem("cat") || "null") ?? {
            name: "",
            age: "",
            breed: "",
            quirks: "",
          },
        ),
      );
      setLogs(
        entry.array().parse(JSON.parse(localStorage.getItem("logs") || "[]")),
      );
    } catch {
      setWarning("Kunde inte läsa sparade uppgifter.");
    }
  }, []);
  function save(key: string, value: unknown) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      setWarning("");
    } catch {
      setWarning("Kunde inte spara på enheten. Kontrollera ledigt utrymme.");
    }
  }
  function update(items: Entry[]) {
    setLogs(items);
    save("logs", items);
  }
  async function select(file?: File) {
    if (!file) return;
    setCurrent(undefined);
    setError("");
    setBusy("Förbereder bilden…");
    setImage("");
    try {
      setImage(await compress(file));
    } catch {
      setError(
        "Bilden kunde inte öppnas. Prova en annan bild i JPEG eller PNG.",
      );
    } finally {
      setBusy("");
    }
  }
  async function analyze() {
    setBusy("Analyserar…");
    setCurrent(undefined);
    setError("");
    try {
      const response = await fetch("/api/analyze-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image, context, note, profile: cat }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error);
        return;
      }
      const item = {
        ...analysis.parse(data),
        name: cat.name,
        id: Date.now(),
        context,
        note,
      };
      update([item, ...logs]);
      setCurrent(item.id);
      requestAnimationFrame(() =>
        document.querySelector("article")?.scrollIntoView({ block: "start" }),
      );
    } catch {
      setError(
        "Kunde inte hämta analysen. Kontrollera anslutningen och försök igen.",
      );
    } finally {
      setBusy("");
    }
  }
  function card(item: Entry) {
    const score = item.pain_stress_score;
    return (
      <article className="space-y-4 scroll-mt-3">
        <h2>{item.mood}</h2>
        <strong>Tecken på smärta eller stress · {score}/10</strong>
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
        <h3>Feline Grimace Scale</h3>
        {(Object.keys(labels) as Array<keyof typeof labels>).map((key) => (
          <p key={key}>
            <b>{labels[key]}</b> · {item.grimace_breakdown[key]}
          </p>
        ))}
        <p className="bg-[#ebf2e9] p-4 rounded-2xl">{item.tip}</p>
        <div className="flex gap-2 flex-wrap">
          {[true, false].map((value) => (
            <button
              disabled={!!busy}
              key={String(value)}
              aria-pressed={item.feedback === value}
              onClick={() =>
                update(
                  logs.map((row) =>
                    row.id === item.id ? { ...row, feedback: value } : row,
                  ),
                )
              }
            >
              {value ? "Stämde bra" : "Nja, inte riktigt"}
            </button>
          ))}
        </div>
      </article>
    );
  }
  return (
    <main className="max-w-xl mx-auto px-5 pt-5 pb-36">
      <header className="flex items-center justify-between mb-7">
        <div className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <PawPrint fill="currentColor" />
          KattKoll
        </div>
        <button
          aria-label="Om KattKoll"
          onClick={() => document.querySelector("dialog")?.showModal()}
        >
          <CircleHelp size={20} />
        </button>
      </header>
      <dialog className="m-auto max-w-sm rounded-3xl p-6 text-inherit space-y-4 backdrop:bg-black/40">
        <h2>Om KattKoll</h2>
        <p>
          Fotografera en vaken katt framifrån i bra ljus. Få med hela ansiktet
          och skuldrorna.
        </p>
        <p>
          Vid analys skickas bilden, profilen och dina uppgifter till Google Gemini.
          Profil och resultat sparas i den här webbläsaren. Bilder sparas inte i
          loggboken.
        </p>
        <p>
          AI kan misstolka ansiktsuttryck. Även vid låg poäng kan katten ha ont.
          Kontakta veterinär vid oro.
        </p>
        <form method="dialog">
          <button>Stäng</button>
        </form>
      </dialog>
      {warning && <p role="alert">{warning}</p>}
      <h1>
        {tab === 0
          ? "Hur mår " + (cat.name.trim() || "din katt") + "?"
          : tabs[tab]}
      </h1>
      {tab === 0 && (
        <>
          <p className="mb-5">Få hjälp att tolka kattens ansiktsuttryck.</p>
          <fieldset disabled={!!busy} className="space-y-5">
            <label className="flex flex-col items-center rounded-3xl bg-[#e6eee5] p-4 cursor-pointer focus-within:ring-2">
              <input
                className="sr-only"
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  void select(file);
                }}
              />
              <img
                src={image || "/cat.svg"}
                alt={image ? "Vald bild" : ""}
                className={
                  image ? "h-52 object-contain mb-3 rounded-xl" : "h-32"
                }
              />
              <span className="flex items-center gap-2 bg-white py-3 px-5 rounded-full shadow-sm font-bold">
                <Camera size={19} />
                {image ? "Byt bild" : "Ta eller välj bild"}
              </span>
              <small className="mt-2">
                Se till att ansiktet och skuldrorna syns.
              </small>
            </label>
            <section>
              <h3>Vad gör katten?</h3>
              <div className="flex flex-wrap gap-2 mt-3">
                {contexts.map((label, i) => {
                  const Icon = situations[i];
                  return (
                    <button
                      key={label}
                      aria-pressed={context === label}
                      onClick={() => {
                        setContext(context === label ? "" : label);
                        setCurrent(undefined);
                      }}
                    >
                      <Icon size={16} />
                      {label}
                    </button>
                  );
                })}
              </div>
            </section>
            <label className="block font-bold">
              Anteckning <small className="font-normal">(valfritt)</small>
              <textarea
                maxLength={500}
                placeholder="Något du har lagt märke till?"
                value={note}
                onChange={(e) => {
                  setNote(e.target.value);
                  setCurrent(undefined);
                }}
              />
            </label>
            <button
              className="primary"
              disabled={!image || !!busy}
              onClick={analyze}
            >
              {busy ? (
                <LoaderCircle className="animate-spin" />
              ) : (
                <Sparkles size={20} />
              )}
              {busy || "Analysera katten med AI"}
            </button>
          </fieldset>
          {error && <p role="alert">{error}</p>}
          <p className="text-center text-xs my-4">
            Bild och uppgifter skickas till Google Gemini. AI kan ha fel.
            <br />
            Kontakta veterinär vid oro oavsett poäng.
          </p>
          {result && card(result)}
        </>
      )}
      {tab === 1 && (
        <article>
          <AudioLines />
          <h2>Din katts ordbok</h2>
          <p>Snart kan du samla kattens ljud och vad de brukar betyda.</p>
        </article>
      )}
      {tab === 2 && (
        <>
          <p>Resultaten sparas på den här enheten.</p>
          {!logs.length && (
            <article>Din första analys visas här när den är klar.</article>
          )}
          {logs.map((item) => (
            <details key={item.id}>
              <summary>
                {item.name || "Min katt"} ·{" "}
                {new Date(item.id).toLocaleString("sv-SE")} ·{" "}
                {item.pain_stress_score}/10
              </summary>
              <p>
                {item.context} {item.note}
              </p>
              {card(item)}
            </details>
          ))}
        </>
      )}
      {tab === 3 && (
        <>
          <p>
            Profilen sparas automatiskt på enheten och följer med vid analys.
          </p>
          <article className="grid gap-4">
            {(Object.keys(fields) as Array<keyof typeof fields>).map((key) => (
              <label key={key}>
                {fields[key]}
                <input
                  maxLength={500}
                  value={cat[key]}
                  onChange={(e) => {
                    const next = { ...cat, [key]: e.target.value };
                    setCat(next);
                    save("cat", next);
                    setCurrent(undefined);
                  }}
                />
              </label>
            ))}
          </article>
        </>
      )}
      <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-stone-200">
        <div className="max-w-xl mx-auto grid grid-cols-4">
          {tabs.map((label, i) => {
            const Icon = icons[i];
            return (
              <button
                key={label}
                aria-current={tab === i ? "page" : undefined}
                onClick={() => {
                  setTab(i);
                  window.scrollTo(0, 0);
                }}
              >
                <Icon size={23} />
                {label}
              </button>
            );
          })}
        </div>
      </nav>
    </main>
  );
}
