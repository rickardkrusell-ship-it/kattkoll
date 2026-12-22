"use client";
import { ShareCard } from "./share-card";
import { useEffect, useRef, useState } from "react";
import {
  Info,
  RotateCcw,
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
  Box,
  Volleyball,
  CircleHelp,
} from "lucide-react";
import { areas, contexts, analysis, type Entry } from "../model";
import { Journal, Family, Dialect, type Props } from "./journal";
import { Usage, aiFetch } from "./usage";
import { Sponsor } from "./sponsor";
import { today } from "../books";
const tabs = ["Analysera", "Dialekt", "Loggbok", "Profil"];
const icons = [ScanFace, AudioLines, BookOpen, Cat];
const situations = [Soup, DoorOpen, Sofa, Box, Volleyball, Moon];
const fields = {
  name: "Namn",
  age: "Ålder",
  breed: "Ras",
  birth: "Födelsedatum",
  sex: "Kön",
  quirks: "Personlighet och egenheter",
  allergies: "Allergier",
  conditions: "Sjukdomar",
  medication: "Mediciner",
};
const labels = {
  ears: "Öron",
  eyes: "Ögon",
  muzzle: "Nosparti",
  whiskers: "Morrhår",
  head_position: "Huvudposition",
};
async function compress(file: File, limit = 1024) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(
      1,
      limit / Math.max(img.naturalWidth, img.naturalHeight),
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
export default function Workspace(
  props: Props & {
    clearWarning: () => void;
    onEditing: (value: boolean) => void;
    onAnalyzing: (value: boolean) => void;
    tab: number;
    setTab: (tab: number) => void;
  },
) {
  const { tab, setTab, record, readOnly, saving, saveBook } = props;
  const { logs, cat } = record.data;
  const [draft, setDraft] = useState(cat),
    [changed, dirty] = useState(false);
  const [current, setCurrent] = useState<number>();
  const [status, notify] = useState("");
  useEffect(() => {
    if (!changed) setDraft(cat);
  }, [cat, changed]);
  const [image, setImage] = useState(""),
    [context, setContext] = useState(""),
    [note, setNote] = useState("");
  const [busy, setBusy] = useState(""),
    [error, setError] = useState(""),
    [draftVersion, setDraftVersion] = useState(record.version);
  useEffect(() => {
    props.onEditing(changed);
    return () => props.onEditing(false);
  }, [changed, props.onEditing]);
  useEffect(() => {
    props.onAnalyzing(!!busy);
    return () => props.onAnalyzing(false);
  }, [busy, props.onAnalyzing]);
  useEffect(() => {
    if (!changed) setDraftVersion(record.version);
  }, [record.version, changed]);
  const result = logs.find((item) => item.id === current);
  const fileInput = useRef<HTMLInputElement>(null);
  const infoDialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const hasMeasurement = Boolean(
    image || context || note || result || error || busy,
  );
  function resetMeasurement() {
    if (fileInput.current) fileInput.current.value = "";
    setImage("");
    setContext("");
    setNote("");
    setCurrent(undefined);
    setError("");
    props.clearWarning();
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({
      top: 0,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  const resetButton = (
    <button
      type="button"
      className="shrink-0 min-h-11"
      disabled={!!busy || saving}
      onClick={resetMeasurement}
    >
      <RotateCcw size={16} aria-hidden />
      Ny mätning
    </button>
  );
  const infoButton = (
    <button
      type="button"
      className="!bg-transparent !border-0 !px-0 min-h-11 underline underline-offset-4 decoration-[#a2b9a9]"
      aria-haspopup="dialog"
      onClick={() => infoDialog.current?.showModal()}
    >
      <Info size={17} aria-hidden />
      Så här bedömer AI:n
    </button>
  );
  async function update(items: Entry[]) {
    return saveBook({ ...record.data, logs: items });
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
      const response = await aiFetch("/api/analyze-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image,
          context,
          note,
          profile: {
            name: cat.name,
            age: cat.age || cat.birth,
            breed: cat.breed,
            quirks: cat.quirks,
          },
        }),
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
      if (!(await update([item, ...logs]))) return;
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
              disabled={!!busy || saving || readOnly}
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
        <div className="flex flex-wrap items-center justify-between gap-x-3 border-t border-stone-200 pt-3">
          {infoButton}
          {tab === 0 && resetButton}
        </div>
      </article>
    );
  }
  return (
    <>
      <div className="flex items-center justify-between mb-3">
        <b>
          {cat.name || "Min katt"} ·{" "}
          {readOnly ? "Läsläge" : record.owner_id ? "Mitt konto" : "På enheten"}
        </b>
        <button
          aria-label="Om KattKoll"
          onClick={() =>
            document.querySelector<HTMLDialogElement>("#about")?.showModal()
          }
        >
          <CircleHelp size={17} />
        </button>
      </div>
      <dialog
        id="about"
        className="m-auto max-w-sm rounded-3xl p-6 text-inherit space-y-4 backdrop:bg-black/40"
      >
        <h2>Om KattKoll</h2>
        <p>
          Fotografera en vaken katt framifrån i bra ljus. Få med hela ansiktet
          och skuldrorna.
        </p>
        <p>
          Vid bildanalys får Google Gemini bilden, situationen, din anteckning,
          namn, ålder eller födelsedatum, ras och egenheter. Analysbilder sparas
          inte i loggboken. Profilbild och journal sparas på enheten som gäst
          eller i ditt konto som inloggad.
        </p>
        <p>
          AI kan misstolka ansiktsuttryck. Även vid låg poäng kan katten ha ont.
          Kontakta veterinär vid oro.
        </p>
        <form method="dialog">
          <button>Stäng</button>
        </form>
      </dialog>

      <dialog ref={infoDialog} aria-labelledby="scale-title">
        <h2 id="scale-title">Inspirerad av Feline Grimace Scale</h2>
        <p>
          Bedömningen utgår från principerna i Feline Grimace Scale – en
          vetenskapligt framtagen skala från Université de Montréal som tittar
          på fem områden i kattens ansikte: öron, ögon, nosparti, morrhår och
          huvudposition.
        </p>
        <p>
          KattKoll summerar fem delpoäng. 0 betyder avslappnat uttryck, 1 en
          måttlig förändring och 2 en tydlig förändring. Om AI:n inte kan bedöma
          alla fem delar får du ingen poäng. Skalan mäter inte stress.
        </p>
        <p className="bg-[#e6eee5] rounded-2xl p-4">
          AI-analysen är ett observationsstöd och inte kliniskt validerad.
          Poängen kan påverkas av ljus, vinkel, pälsfärg eller om katten sover.
          Kontakta alltid veterinär om du är orolig för din katt, oavsett poäng.
        </p>
        <form method="dialog">
          <button className="primary">Stäng</button>
        </form>
      </dialog>
      <div className="flex flex-wrap items-center gap-x-3 mb-2">
        <h1
          ref={heading}
          tabIndex={-1}
          className="min-w-0 max-w-full focus:outline-none"
        >
          {tab === 0
            ? "Hur mår " + (cat.name.trim() || "din katt") + "?"
            : tabs[tab]}
        </h1>
        {tab === 0 && hasMeasurement && (
          <div className="ml-auto">{resetButton}</div>
        )}
      </div>
      {tab !== 3 && !readOnly && <Usage />}
      {tab === 0 && !readOnly && (
        <>
          <p>Få hjälp att tolka kattens ansiktsuttryck.</p>
          <div className="mb-2">{infoButton}</div>
          <fieldset
            disabled={!!busy || saving || readOnly}
            className="space-y-5"
          >
            <label className="flex flex-col items-center rounded-3xl bg-[#e6eee5] p-4 cursor-pointer focus-within:ring-2">
              <input
                className="sr-only"
                ref={fileInput}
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
                Fotografera en vaken katt framifrån i bra ljus. Få med öron,
                ansikte och skuldror.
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
            Bild, profiluppgifter och anteckning skickas till Google Gemini. AI
            kan ha fel.
            <br />
            Kontakta veterinär vid oro oavsett poäng.
          </p>
          {result && (
            <>
              {card(result)}
              <ShareCard key={result.id} entry={result} image={image} />
              {result.pain_stress_score < 7 && <Sponsor slot="result" />}
            </>
          )}
        </>
      )}
      {tab === 1 && <Dialect {...props} />}
      {tab === 2 && (
        <>
          <Journal {...props} />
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
      {tab === 2 && <Sponsor slot="journal" />}
      {tab === 3 && (
        <>
          <article>
            <fieldset
              disabled={readOnly || !!busy || saving}
              className="grid gap-4"
            >
              <div className="flex gap-4 items-center">
                <img
                  alt="Profilbild"
                  src={draft.photo || "/cat.svg"}
                  className="w-24 h-24 rounded-full bg-[#e6eee5] object-cover"
                />
                {!readOnly && (
                  <label className="underline cursor-pointer">
                    Välj profilbild
                    <input
                      className="sr-only"
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (!file) return;
                        setBusy("Bearbetar…");
                        try {
                          const photo = await compress(file, 240);
                          setDraft({ ...draft, photo });
                          dirty(true);
                          notify("");
                        } catch {
                          notify("Bilden kunde inte öppnas.");
                        } finally {
                          setBusy("");
                        }
                      }}
                    />
                  </label>
                )}
              </div>
              {(Object.keys(fields) as Array<keyof typeof fields>).map(
                (key) => (
                  <label key={key}>
                    {fields[key]}
                    <input
                      maxLength={500}
                      type={key === "birth" ? "date" : "text"}
                      max={key === "birth" ? today() : undefined}
                      value={draft[key]}
                      onChange={(e) => {
                        setDraft({ ...draft, [key]: e.target.value });
                        dirty(true);
                        notify("");
                      }}
                    />
                  </label>
                ),
              )}
              {!readOnly && (
                <button
                  className="primary"
                  disabled={
                    !draft.name.trim() ||
                    !changed ||
                    draft.birth > today() ||
                    draftVersion !== record.version
                  }
                  onClick={async () => {
                    if (await saveBook({ ...record.data, cat: draft })) {
                      dirty(false);
                      notify("Profilen är sparad.");
                    }
                  }}
                >
                  Spara profil
                </button>
              )}
              {changed && (
                <>
                  <small>
                    {draftVersion !== record.version
                      ? "Profilen har ändrats på en annan enhet. Ångra för att läsa den senaste versionen."
                      : "Spara eller ångra ändringarna innan du byter katt."}
                  </small>
                  <button
                    onClick={() => {
                      setDraft(cat);
                      dirty(false);
                      notify("");
                    }}
                  >
                    Ångra ändringar
                  </button>
                </>
              )}
              <p role="status">{status}</p>
            </fieldset>
          </article>
          {!readOnly && <Family {...props} />}
        </>
      )}
      <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-stone-200">
        <div className="max-w-xl mx-auto grid grid-cols-4">
          {tabs.map((label, i) => {
            const Icon = icons[i];
            return (
              <button
                key={label}
                disabled={changed || saving || !!busy || (readOnly && i === 0)}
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
    </>
  );
}
