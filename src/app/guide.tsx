export function Guide() {
  return (
    <section className="mt-8 border-t border-stone-200 pt-5">
      <h2>Förstå din katt</h2>
      <details>
        <summary>
          <h3 className="inline">
            Hur vet man om en katt har ont eller är stressad?
          </h3>
        </summary>
        <p className="mt-3">
          Feline Grimace Scale används för att bedöma tecken på akut smärta.
          Titta på öron, ögon, nosparti, morrhår och huvudets position när
          katten är vaken. Stress kan också påverka uttrycket. Skalan mäter inte
          stress. Lägg märke till om katten äter, rör sig eller söker kontakt på
          ett annat sätt än vanligt.
        </p>
      </details>
      <details>
        <summary>
          <h3 className="inline">
            Varför jamar min katt? – Så fungerar din personliga dialektordbok
          </h3>
        </summary>
        <p className="mt-3">
          Ett jamande vid dörren kan betyda något annat än samma ljud vid
          matskålen. Spela in ljudet i Dialekt, beskriv situationen och justera
          AI:ns förslag utifrån vad som hände sedan. Med tiden kan du se vilka
          mönster som återkommer hos just din katt.
        </p>
      </details>
      <h3 className="mt-5">Viktigt att veta</h3>
      <p className="mt-2 text-sm">
        KattKoll är ett observationsstöd och ersätter inte veterinär.
        AI-analysen är inte kliniskt validerad. Även en katt med låg poäng kan
        ha ont. Kontakta veterinär om du är orolig, oavsett poäng.
      </p>
    </section>
  );
}
