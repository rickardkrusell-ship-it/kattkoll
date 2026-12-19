import { useState, type FormEvent } from "react";
import { db } from "../books";

const labels = {
  signup: "Skapa konto",
  login: "Logga in",
  link: "Skicka inloggningslänk",
  change: "Spara nytt lösenord",
};
type Mode = keyof typeof labels;
const messages: Record<string, string> = {
  invalid_credentials:
    "Fel e-postadress eller lösenord. Du kan också logga in med en mejllänk.",
  email_not_confirmed:
    "Bekräfta din e-postadress via länken i mejlet innan du loggar in.",
  weak_password:
    "Välj ett längre lösenord med både bokstäver, siffror och specialtecken.",
  same_password: "Välj ett annat lösenord än ditt nuvarande.",
  signup_disabled: "Registreringen är tillfälligt stängd.",
  email_address_not_authorized:
    "Mejl kan ännu bara skickas till projektets team. Administratören behöver konfigurera SMTP i Supabase.",
  email_address_invalid: "Kontrollera e-postadressen.",
  user_already_exists: "Prova att logga in med din e-postadress.",
};
export default function AccountForm({
  initial,
  google = false,
}: {
  initial: Mode;
  google?: boolean;
}) {
  const [mode, setMode] = useState<Mode>(initial),
    [busy, setBusy] = useState(false),
    [message, notify] = useState("");
  const change = mode === "change",
    create = mode === "signup",
    link = mode === "link";
  function switchTo(next: Mode) {
    setMode(next);
    notify("");
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!db || busy) return;
    const form = e.currentTarget,
      fields = new FormData(form);
    const email = String(fields.get("email") ?? "").trim(),
      password = String(fields.get("password") ?? "");
    if (!change && !form.querySelector("input[type=email]")?.matches(":valid"))
      return notify("Ange en giltig e-postadress.");
    if (!link && !password) return notify("Ange ditt lösenord.");
    if (create || change) {
      if (password.length < 8)
        return notify("Lösenordet behöver minst åtta tecken.");
      if (password !== fields.get("repeat"))
        return notify("Lösenorden stämmer inte överens.");
    }
    notify("");
    setBusy(true);
    try {
      const emailRedirectTo = location.origin;
      const { error } = change
        ? await db.auth.updateUser({ password })
        : create
          ? await db.auth.signUp({
              email,
              password,
              options: { emailRedirectTo },
            })
          : link
            ? await db.auth.signInWithOtp({
                email,
                options: { emailRedirectTo, shouldCreateUser: false },
              })
            : await db.auth.signInWithPassword({ email, password });
      if (error) {
        if (error.status === 429)
          return notify(
            "För många försök. Vänta en stund innan du försöker igen.",
          );
        return notify(
          messages[error.code ?? ""] ??
            (link
              ? "Kunde inte skicka länken. Kontrollera adressen eller skapa ett konto."
              : "Det gick inte att slutföra. Kontrollera uppgifterna och försök igen."),
        );
      }
      form.reset();
      if (change) notify("Ditt lösenord är uppdaterat.");
      if (create)
        notify(
          "Kolla din inkorg och skräppost. Bekräfta ett nytt konto via länken i mejlet. Har du redan ett konto kan du logga in direkt.",
        );
      if (link)
        notify(
          "Öppna länken i mejlet för att logga in. Under Mitt konto kan du sedan välja ett nytt lösenord.",
        );
    } catch {
      notify("Kunde inte nå inloggningstjänsten. Försök igen senare.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <fieldset disabled={busy} className="grid gap-3">
      {!change && (
        <div className="grid grid-cols-2 gap-2">
          <button aria-pressed={create} onClick={() => switchTo("signup")}>
            Skapa konto
          </button>
          <button aria-pressed={!create} onClick={() => switchTo("login")}>
            Logga in
          </button>
        </div>
      )}
      <form noValidate onSubmit={submit} className="grid gap-3">
        {!change && (
          <label>
            E-post
            <input required name="email" type="email" autoComplete="email" />
          </label>
        )}
        {!link && (
          <label>
            {change ? "Nytt lösenord" : "Lösenord"}
            <input
              key={mode}
              name="password"
              type="password"
              required
              autoComplete={
                create || change ? "new-password" : "current-password"
              }
            />
            {(change || create) && <small>Minst åtta tecken</small>}
          </label>
        )}
        {(create || change) && (
          <label>
            Bekräfta lösenord
            <input
              type="password"
              name="repeat"
              required
              autoComplete="new-password"
            />
          </label>
        )}
        {link && (
          <p>
            Få en engångslänk till ditt befintliga konto. Efter inloggning kan
            du byta lösenord under Mitt konto.
          </p>
        )}
        <button className="primary">{busy ? "Vänta…" : labels[mode]}</button>
      </form>
      {message && <p role="status">{message}</p>}
      {mode === "login" && (
        <button onClick={() => switchTo("link")}>
          Glömt lösenordet? Använd mejllänk
        </button>
      )}
      {google && !change && (
        <button
          onClick={async () => {
            try {
              if (
                (
                  await db!.auth.signInWithOAuth({
                    provider: "google",
                    options: { redirectTo: location.origin },
                  })
                ).error
              )
                throw Error();
            } catch {
              notify("Kunde inte starta Google-inloggningen.");
            }
          }}
        >
          Fortsätt med Google
        </button>
      )}
    </fieldset>
  );
}
