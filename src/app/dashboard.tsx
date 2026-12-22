"use client";
import { useEffect, useState, useRef } from "react";
import { googleEnabled, db, guests, fresh, hasContent } from "../books";
import { UserRound, Plus, ChevronRight } from "lucide-react";
import AccountForm from "./account-form";
import { Guide } from "./guide";
import Workspace from "./workspace";
import type { User } from "@supabase/supabase-js";

import { useBooks } from "./use-books";
import { Brand } from "./brand";

const tabs = ["analysera", "dialekt", "loggbok", "profil"];
const sections = ["start", "funktioner", "kattkunskap", "fragor"];
export default function Home({ children }: { children: React.ReactNode }) {
  const [user, set] = useState<User | null | undefined>(undefined);
  useEffect(() => {
    if (!db) {
      set(null);
      return;
    }
    let wasGuest = false;
    const { data } = db.auth.onAuthStateChange((event, session) => {
      if (
        wasGuest &&
        event === "SIGNED_IN" &&
        session &&
        sections.includes(location.hash.slice(1))
      ) {
        location.hash = "analysera";
      }
      wasGuest = !session;
      set(session?.user ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  return (
    <Dashboard key={user?.id ?? "guest"} user={user}>
      {children}
    </Dashboard>
  );
}
function Dashboard({
  user,
  children,
}: {
  user: User | null | undefined;
  children: React.ReactNode;
}) {
  const [section, setSection] = useState("");
  const welcome =
    sections.includes(section) || (!user && !tabs.includes(section));
  useEffect(() => {
    function navigate() {
      const hash = window.location.hash.slice(1);
      const index = tabs.indexOf(hash);
      setSection(hash);
      if (index >= 0) {
        go(index);
        window.scrollTo(0, 0);
      } else if (sections.includes(hash)) {
        requestAnimationFrame(() =>
          document.getElementById(hash)?.scrollIntoView(),
        );
      }
    }
    navigate();
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);
  function changeTab(index: number) {
    go(index);
    history.replaceState(history.state, "", "#" + tabs[index]);
    setSection(tabs[index]);
  }
  const [tab, go] = useState(0);
  const { rows, selectedRow, choose, ready, error, warn, saving, write } =
    useBooks(user, !welcome);
  const readOnly = selectedRow?.owner_id !== (user?.id ?? "");
  const [editing, setEditing] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [login, setLogin] = useState(""),
    [name, setName] = useState("");
  const [google, setGoogle] = useState(false);
  const account = useRef<HTMLDialogElement>(null),
    create = useRef<HTMLDialogElement>(null);
  const [initial, setInitial] = useState<"login" | "signup">("signup");
  const [open, setOpen] = useState(false);
  function showAccount(mode: "login" | "signup") {
    setLogin("");
    setInitial(mode);
    setOpen(true);
    account.current?.showModal();
    if (!user) void googleEnabled().then(setGoogle);
  }
  async function migrate() {
    try {
      const list = guests().filter(
        (r) => !rows.some((x) => x.id === r.id) && hasContent(r.data),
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
        if (await write(list, true)) changeTab(3);
      }
    } catch {
      setLogin("Kunde inte läsa gästdatan.");
    }
  }
  return (
    <main
      id="start"
      className={welcome ? "public-site" : "max-w-xl mx-auto px-5 pt-5 pb-36"}
    >
      <header
        className={
          welcome
            ? "wrap masthead"
            : "flex items-center justify-between flex-wrap gap-2 mb-6"
        }
      >
        <Brand disabled={analyzing || editing || saving} />
        {welcome && (
          <nav aria-label="På startsidan">
            <a href="#funktioner">Så funkar det</a>
            <a href="#kattkunskap">Kattkunskap</a>
            <a href="#fragor">Vanliga frågor</a>
          </nav>
        )}
        {user && welcome ? (
          <a href="#analysera" className="action solid">
            Mina katter
          </a>
        ) : user ? (
          <button
            disabled={analyzing || editing}
            onClick={() => showAccount("login")}
          >
            <UserRound size={17} />
            Mitt konto
          </button>
        ) : (
          <div className="account-actions flex items-center gap-1">
            <button
              className="!bg-transparent !border-0 !px-2"
              disabled={analyzing || editing}
              onClick={() => showAccount("login")}
            >
              Logga in
            </button>
            <button
              aria-pressed="true"
              disabled={analyzing || editing}
              onClick={() => showAccount("signup")}
            >
              Skapa konto
            </button>
          </div>
        )}
      </header>
      <dialog
        ref={account}
        onClose={() => setOpen(false)}
        aria-labelledby="account-title"
      >
        <h2 id="account-title">{user ? "Mitt konto" : "Välkommen"}</h2>
        {user ? (
          <>
            <p>{user.email}</p>
            {open && (
              <details>
                <summary>Byt lösenord</summary>
                <AccountForm initial="change" />
              </details>
            )}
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
            {!open ? null : db ? (
              <AccountForm initial={initial} google={google} />
            ) : (
              <p>
                Konton är ännu inte aktiverade här. Du kan använda alla lokala
                funktioner som gäst.
              </p>
            )}
          </>
        )}
        <p className="text-sm">
          <a className="underline" href="/integritet">
            Integritetspolicy
          </a>{" "}
          och{" "}
          <a className="underline" href="/villkor">
            användarvillkor
          </a>
        </p>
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
            const reuse = !user && rows.length === 1 && !hasContent(first.data);
            const added = fresh(name.trim());
            if (reuse) added.id = first.id;
            if (await write([added], !reuse)) {
              changeTab(3);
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
      {welcome ? (
        children
      ) : (
        <>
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
                        if (r.owner_id !== (user?.id ?? "")) changeTab(2);
                        else if (r.id === selectedRow?.id) changeTab(3);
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
                                new Date(logs[0].id).toLocaleDateString(
                                  "sv-SE",
                                  {
                                    day: "numeric",
                                    month: "short",
                                  },
                                )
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
                  tab={tab === 0 && readOnly ? 2 : tab}
                  clearWarning={() => warn("")}
                  setTab={changeTab}
                  readOnly={readOnly}
                  editing={editing}
                  saving={saving}
                  onEditing={setEditing}
                  onAnalyzing={setAnalyzing}
                  saveBook={(data) => write([{ ...selectedRow, data }])}
                />
              ) : (
                <article>
                  <h2>Vem bor hos dig?</h2>
                  <p>
                    Lägg till din första katt eller kopiera dina gästprofiler
                    under Mitt konto.
                  </p>
                </article>
              )}
            </>
          )}
          {tab === 0 && <Guide />}
          <div className="flex gap-4 mt-6 text-sm underline">
            <a href="#start">Om KattKoll</a>
            <a href="/integritet">Integritet</a>
            <a href="/villkor">Villkor</a>
          </div>
        </>
      )}
    </main>
  );
}
