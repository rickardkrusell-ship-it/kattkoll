import { useEffect, useState } from "react";
import { today, type BookProps, type Book } from "../books";
import { compress } from "./compress";
import { Family } from "./family";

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

type Cat = Book["cat"];

export function Profile({
  record,
  readOnly,
  saving,
  saveBook,
  onEditing,
  setBusy,
  busy,
}: BookProps & {
  onEditing: (changed: boolean) => void;
  busy: string;
  setBusy: (message: string) => void;
}) {
  const [pending, setPending] = useState<{ cat: Cat; version: number } | null>(
    null,
  );
  const [status, notify] = useState("");
  const draft = pending?.cat ?? record.data.cat;
  const changed = !!pending;
  const conflict = changed && pending.version !== record.version;
  useEffect(() => {
    onEditing(changed);
    return () => onEditing(false);
  }, [changed, onEditing]);
  function edit(cat: Cat) {
    setPending({ cat, version: pending?.version ?? record.version });
    notify("");
  }
  return (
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
                      edit({ ...draft, photo });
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
          {(Object.keys(fields) as Array<keyof typeof fields>).map((key) => (
            <label key={key}>
              {fields[key]}
              <input
                maxLength={500}
                type={key === "birth" ? "date" : "text"}
                max={key === "birth" ? today() : undefined}
                value={draft[key]}
                onChange={(e) => {
                  edit({ ...draft, [key]: e.target.value });
                }}
              />
            </label>
          ))}
          {!readOnly && (
            <button
              className="primary"
              disabled={
                !draft.name.trim() ||
                !changed ||
                draft.birth > today() ||
                conflict
              }
              onClick={async () => {
                if (await saveBook({ ...record.data, cat: draft })) {
                  setPending(null);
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
                {conflict
                  ? "Profilen har ändrats på en annan enhet. Ångra för att läsa den senaste versionen."
                  : "Spara eller ångra ändringarna innan du byter katt."}
              </small>
              <button
                onClick={() => {
                  setPending(null);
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
      {!readOnly && <Family record={record} />}
    </>
  );
}
