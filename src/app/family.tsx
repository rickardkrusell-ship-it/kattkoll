import { useEffect, useState } from "react";
import { db, type Row } from "../books";

export function Family({ record }: { record: Row }) {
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
