"use client";
import { useEffect, useState, useRef } from "react";
import {
  googleEnabled,
  db,
  guests,
  row,
  storage,
  fresh,
  type Row,
  type Book,
} from "../books";
import { PawPrint, UserRound, Plus, ChevronRight } from "lucide-react";
import Workspace from "./workspace";
import type { User } from "@supabase/supabase-js";

export default function Home() {
  const [user, set] = useState<User | null | undefined>(undefined);
  useEffect(() => {
    if (!db) {
      set(null);
      return;
    }
    const { data } = db.auth.onAuthStateChange((_, session) =>
      set(session?.user ?? null),
    );
    return () => data.subscription.unsubscribe();
  }, []);
  if (user === undefined) return <main className="p-8">Hämtar KattKoll…</main>;
  return <Dashboard key={user?.id ?? "guest"} user={user} />;
}
function Dashboard({ user }: { user: User | null }) {
  const [rows, setRows] = useState<Row[]>([]),
    [selected, choose] = useState(""),
    [ready, setReady] = useState(false);
  const [error, warn] = useState(""),
    [saving, lock] = useState(false),
    [tab, go] = useState(0);
  const [editing, setEditing] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [login, setLogin] = useState(""),
    [name, setName] = useState("");
  const [google, setGoogle] = useState(false);
  const account = useRef<HTMLDialogElement>(null),
    create = useRef<HTMLDialogElement>(null);
  const epoch = useRef(0),
    writing = useRef(false);
  const selectedRow = rows.find((r) => r.id === selected) ?? rows[0];
  useEffect(() => {
    let alive = true;
    async function refresh() {
      if (writing.current || document.hidden) return;
      const token = ++epoch.current;
      try {
        let list: Row[];
        if (user && db) {
          const { data, error } = await db
            .from("cat_books")
            .select("*")
            .order("id");
          if (error) throw error;
          list = data.flatMap((item) => {
            const parsed = row.safeParse(item);
            if (parsed.success) return [parsed.data];
            if (item.owner_id === user.id) throw Error();
            return [];
          });
        } else list = guests();
        if (!alive || epoch.current !== token) return;
        setRows(list);
        setReady(true);
        choose((id) =>
          list.some((r) => r.id === id) ? id : (list[0]?.id ?? ""),
        );
      } catch {
        if (alive)
          warn(
            "Kunde inte läsa profilerna. Kontrollera anslutningen och lagringen och ladda om sidan.",
          );
      }
    }
    refresh();
    const timer = user ? setInterval(refresh, 45000) : undefined;
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      alive = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [user]);
  async function write(next: Row[], insert = false) {
    if (writing.current) return false;
    writing.current = true;
    epoch.current++;
    lock(true);
    warn("");
    try {
      const records = next.map((item) =>
        row.parse({
          ...item,
          owner_id: user?.id ?? "",
          version: insert ? 1 : item.version + 1,
        }),
      );
      const record = records[0];
      const list = insert
        ? [...rows, ...records]
        : rows.map((r) => (r.id === record.id ? record : r));
      if (user && db) {
        const table = db.from("cat_books");
        const query = insert
          ? table.insert(records)
          : table
              .update({ data: record.data, version: record.version })
              .eq("id", record.id)
              .eq("version", record.version - 1)
              .eq("owner_id", user.id);
        const { error, data } = await query.select("id");
        if (error || data.length !== records.length) throw Error();
      } else {
        if (JSON.stringify(guests()) !== JSON.stringify(rows)) throw Error();
        localStorage.setItem(storage, JSON.stringify(list));
      }
      setRows((previous) =>
        insert
          ? [...previous, ...records]
          : previous.map((r) => (r.id === record.id ? record : r)),
      );
      if (insert) {
        choose(record.id);
        go(3);
      }
      return true;
    } catch {
      warn(
        "Kunde inte spara. Kontrollera ledigt utrymme och anslutning. Om profilen har ändrats på en annan enhet behöver du ladda om.",
      );
      return false;
    } finally {
      writing.current = false;
      lock(false);
    }
  }
  async function auth(email?: string) {
    if (!db) return;
    try {
      const redirectTo = location.origin;
      if (email) {
        const { error } = await db.auth.signInWithOtp({
          email,
          options: { emailRedirectTo: redirectTo },
        });
        if (error) throw error;
        setLogin(
          "Öppna länken i din e-post i samma webbläsare för att logga in.",
        );
      } else {
        const { error } = await db.auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo },
        });
        if (error) throw error;
      }
    } catch {
      setLogin("Det gick inte att starta inloggningen. Försök igen senare.");
    }
  }
  async function migrate() {
    try {
      const list = guests().filter(
        (r) =>
          !rows.some((x) => x.id === r.id) &&
          (Object.values(r.data.cat).some(Boolean) ||
            r.data.logs.length ||
            r.data.notes.length ||
            r.data.words.length),
      );
      if (!list.length) {
        setLogin("Inga nya gästprofiler att kopiera.");
        return;
      }
      if (
        confirm(
          "Kopiera följande gästprofiler med hela journalen till ditt konto? " +
            list.map((r) => r.data.cat.name || "Min katt").join(", "),
        )
      ) {
        account.current?.close();
        await write(list, true);
      }
    } catch {
      setLogin("Kunde inte läsa gästdatan.");
    }
  }
  return (
    <main className="max-w-xl mx-auto px-5 pt-5 pb-36">
      <header className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <PawPrint fill="currentColor" />
          KattKoll
        </div>
        <button
          disabled={analyzing || editing}
          onClick={() => {
            account.current?.showModal();
            if (!user) void googleEnabled().then(setGoogle);
          }}
        >
          <UserRound size={17} />
          {user ? "Mitt konto" : "Gäst · Logga in"}
        </button>
      </header>
      <dialog ref={account}>
        <h2>{user ? "Mitt konto" : "Välkommen"}</h2>
        {user ? (
          <>
            <p>{user.email}</p>
            <p>
              Dina katter synkas när sidan är aktiv. Gästprofiler stannar på
              enheten tills du väljer att kopiera dem.
            </p>
            <button disabled={!ready || saving} onClick={migrate}>
              Kopiera gästprofiler
            </button>
            <button
              onClick={async () => {
                if ((await db!.auth.signOut({ scope: "local" })).error)
                  setLogin("Kunde inte logga ut. Försök igen.");
              }}
            >
              Logga ut
            </button>
          </>
        ) : (
          <>
            <p>
              Som gäst sparar du på den här enheten. Ett konto låter dig följa
              dina katter på flera enheter och dela med familjen.
            </p>
            {db ? (
              <>
                {google && (
                  <button onClick={() => auth()}>Fortsätt med Google</button>
                )}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    auth(String(new FormData(e.currentTarget).get("email")));
                  }}
                >
                  <label>
                    E-post
                    <input
                      required
                      name="email"
                      type="email"
                      autoComplete="email"
                    />
                  </label>
                  <button className="primary mt-3">
                    Skicka inloggningslänk
                  </button>
                </form>
              </>
            ) : (
              <p>
                Konton är ännu inte aktiverade här. Du kan använda alla lokala
                funktioner som gäst.
              </p>
            )}
          </>
        )}
        <p role="status">{login}</p>
        <button onClick={() => account.current?.close()}>Stäng</button>
      </dialog>
      <dialog ref={create}>
        <h2>Lägg till katt</h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!name.trim()) return;
            const first = rows[0];
            const reuse =
              !user &&
              rows.length === 1 &&
              !Object.values(first.data.cat).some(Boolean) &&
              !first.data.logs.length &&
              !first.data.notes.length &&
              !first.data.words.length;
            const added = fresh(name.trim());
            if (reuse) added.id = first.id;
            if (await write([added], !reuse)) {
              go(3);
              setName("");
              create.current?.close();
            }
          }}
        >
          <label>
            Kattens namn
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={70}
            />
          </label>
          <button disabled={saving || !name.trim()} className="primary my-3">
            Skapa profil
          </button>
        </form>
        {error && <p role="alert">{error}</p>}
        <button onClick={() => create.current?.close()}>Avbryt</button>
      </dialog>
      {error && (
        <p role="alert" className="sticky top-0 z-10 bg-white">
          {error}
        </p>
      )}
      {ready && (
        <>
          <div className="flex items-center justify-between">
            <h3>Mina katter</h3>
            <button
              disabled={saving || analyzing || editing}
              onClick={() => create.current?.showModal()}
            >
              <Plus size={16} />
              Lägg till katt
            </button>
          </div>
          <div className="cats">
            {rows.map((r) => {
              const { cat, logs } = r.data;
              return (
                <button
                  key={r.id}
                  disabled={saving || analyzing || editing}
                  aria-pressed={selectedRow?.id === r.id}
                  onClick={() => {
                    choose(r.id);
                    if (r.owner_id !== (user?.id ?? "")) go(2);
                    else if (r.id === selectedRow?.id) go(3);
                  }}
                >
                  <img alt="" src={cat.photo || "/cat.svg"} />
                  <span>
                    <b>{cat.name || "Min katt"}</b>
                    <small>
                      {r.owner_id !== (user?.id ?? "")
                        ? "Delad · läsläge"
                        : logs[0]
                          ? logs[0].pain_stress_score +
                            "/10 · " +
                            new Date(logs[0].id).toLocaleDateString("sv-SE", {
                              day: "numeric",
                              month: "short",
                            })
                          : "Ingen analys"}
                    </small>
                  </span>
                  <ChevronRight size={14} />
                </button>
              );
            })}
          </div>
          {selectedRow ? (
            <Workspace
              key={selectedRow.id}
              record={selectedRow}
              tab={
                tab === 0 && selectedRow.owner_id !== (user?.id ?? "") ? 2 : tab
              }
              setTab={go}
              readOnly={selectedRow.owner_id !== (user?.id ?? "")}
              saving={saving}
              onEditing={setEditing}
              onAnalyzing={setAnalyzing}
              saveBook={(data: Book) => write([{ ...selectedRow, data }])}
            />
          ) : (
            <article>
              <h2>Vem bor hos dig?</h2>
              <p>
                Lägg till din första katt eller kopiera dina gästprofiler under
                Mitt konto.
              </p>
            </article>
          )}
        </>
      )}
    </main>
  );
}
