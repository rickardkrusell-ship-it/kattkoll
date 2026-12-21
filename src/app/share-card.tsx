"use client";
import { useEffect, useRef, useState } from "react";
import { Download, Share2 } from "lucide-react";
import type { Entry } from "../model";

const quotes: Record<string, string> = {
  "Vid matskålen": "Jag ser faktiskt botten av skålen.",
  "Vid dörren": "Öppna. Jag bestämmer mig sen.",
  "Soffan/vilar": "Du får plats på golvet.",
  Lekfull: "Den där strumpan rörde på sig.",
  "Mitt i natten": "Är det för tidigt för frukost?",
};

async function renderCard(image: string, entry: Entry) {
  const photo = new Image();
  photo.src = image;
  await Promise.all([
    photo.decode(),
    document.fonts.load('600 64px "Fraunces Variable"'),
    document.fonts.load("600 54px Caveat"),
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error();
  ctx.fillStyle = "#faf8f5";
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.textAlign = "center";
  ctx.fillStyle = "#1b4332";
  ctx.font = '600 64px "Fraunces Variable", Georgia';
  ctx.fillText(entry.name.trim() || "Min katt", 540, 94, 920);
  const scale = Math.min(980 / photo.width, 800 / photo.height);
  const w = photo.width * scale,
    h = photo.height * scale;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(540 - w / 2, 540 - h / 2, w, h, 50);
  ctx.clip();
  ctx.drawImage(photo, 540 - w / 2, 540 - h / 2, w, h);
  ctx.restore();
  ctx.font = '600 45px "DM Sans Variable", sans-serif';
  ctx.fillText(
    "AI:s intryck · " +
      entry.mood.slice(0, 54) +
      (entry.mood.length > 54 ? "…" : ""),
    540,
    1020,
    960,
  );
  ctx.fillStyle = "#a54d32";
  ctx.font = "600 54px Caveat, cursive";
  const serious =
    entry.pain_stress_score !== 0 ||
    entry.context === "Gömmer sig" ||
    /smärt|\bont\b|stress|orol|rädd|obehag|sjuk|skad|lidande|\bspänd|slö|veterinär/i.test(
      [
        entry.mood,
        entry.note,
        entry.explanation,
        entry.tip,
        ...Object.values(entry.grimace_breakdown),
      ].join(" "),
    );
  if (serious) {
    ctx.fillText("En stund i kattens vardag", 540, 1126, 960);
  } else {
    ctx.fillText(
      "”" +
        (quotes[entry.context] ?? "Jag var faktiskt först på bilden.") +
        "”",
      540,
      1110,
      960,
    );
    ctx.font = '28px "DM Sans Variable", sans-serif';
    ctx.fillText("Påhittad kattreplik", 540, 1160);
  }
  ctx.fillStyle = "#1b4332";
  ctx.fillRect(0, 1220, 1080, 130);
  ctx.fillStyle = "white";
  ctx.font = '600 38px "Fraunces Variable", Georgia';
  ctx.fillText("KattKoll · " + location.hostname, 540, 1277, 940);
  ctx.font = '26px "DM Sans Variable", sans-serif';
  ctx.fillText("En AI-tolkning som aldrig ersätter veterinär.", 540, 1321);
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject()), "image/png"),
  );
  return new File([blob], "kattkoll.png", { type: "image/png" });
}

export function ShareCard({ image, entry }: { image: string; entry: Entry }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [file, setFile] = useState<File>();
  const [url, setUrl] = useState("");
  const [error, warn] = useState("");
  const [busy, setBusy] = useState(false);
  const preview = useRef("");
  useEffect(
    () => () => {
      URL.revokeObjectURL(preview.current);
    },
    [],
  );
  function release() {
    URL.revokeObjectURL(preview.current);
    preview.current = "";
    setFile(undefined);
    setUrl("");
  }
  async function prepare() {
    warn("");
    setBusy(true);
    try {
      const card = await renderCard(image, entry);
      if (!dialog.current) return;
      preview.current = URL.createObjectURL(card);
      setUrl(preview.current);
      setFile(card);
      dialog.current.showModal();
    } catch {
      release();
      warn("Kunde inte skapa kortet. Prova igen.");
    } finally {
      setBusy(false);
    }
  }
  async function share() {
    if (!file) return;
    try {
      await navigator.share({ files: [file] });
    } catch (e) {
      if (!(e instanceof Error && e.name === "AbortError"))
        warn("Kunde inte dela. Spara kortet som bild i stället.");
    }
  }
  if (!image || entry.pain_stress_score >= 4) return null;
  return (
    <>
      <button className="mt-4 mx-auto" onClick={prepare} disabled={busy}>
        <Share2 size={17} />
        {busy ? "Skapar kort…" : "Skapa delningskort"}
      </button>
      {!file && error && <p role="alert">{error}</p>}
      <dialog ref={dialog} onClose={release} aria-labelledby="share-title">
        <h2 id="share-title">Ditt kattkort</h2>
        <p className="text-sm">
          Granska bilden och texten. Kortet skapas på din enhet. Anteckningar
          och poäng följer inte med.
        </p>
        {url && (
          <img
            src={url}
            alt="Förhandsvisning av kattkortet"
            className="max-h-[48dvh] mx-auto rounded-xl"
          />
        )}
        {error && <p role="alert">{error}</p>}
        {file && navigator.canShare?.({ files: [file] }) && (
          <button className="primary" onClick={share}>
            <Share2 size={18} />
            Dela kortet
          </button>
        )}
        <div className="flex items-center justify-between gap-2">
          <a
            className="inline-flex items-center gap-1 font-semibold"
            href={url}
            download="kattkoll.png"
          >
            <Download size={18} />
            Spara som bild
          </a>
          <button onClick={() => dialog.current?.close()}>Stäng</button>
        </div>
      </dialog>
    </>
  );
}
