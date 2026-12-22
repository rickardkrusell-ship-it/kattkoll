import { useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
import { today, type BookProps } from "../books";
import { AnalysisError, requestAnalysis } from "./usage";
import { wav } from "./audio";

export function Dialect({ record, readOnly, saving, saveBook }: BookProps) {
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
                        throw new AnalysisError(
                          "Välj ett spelbart ljudklipp på högst 15 sekunder.",
                        );
                      });
                      const result = await requestAnalysis("/api/interpret", {
                        mode: "sound",
                        audio,
                        context,
                        dictionary: data.words.slice(0, 8),
                      });
                      setSound(result.sound);
                      setMeaning(result.meaning);
                    } catch (e) {
                      warn(
                        e instanceof AnalysisError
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
