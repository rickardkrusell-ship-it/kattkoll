# Inför lanseringen

## Före bred spridning

- Ange ett offentligt namn eller företagsnamn i `KATTKOLL_OPERATOR` och en fungerande e-postadress i `KATTKOLL_CONTACT_EMAIL` när de finns. Båda läses vid bygget. Lämna dem tomma tills dess. Då visas ingen påhittad avsändare eller mejllänk.
- Granska `/integritet`, `/villkor` och `/kontakt`. Integritetstexten är ett utkast. Komplettera med verkliga rättsliga grunder, lagringstider, mottagare, eventuella tredjelandsöverföringar och rutiner för registerutdrag och radering. Kontrollera avtal och datahantering för den aktuella nivån hos Google, Supabase och Vercel. Säkerställ särskilt att Gemini-villkoren tillåter användningen för svenska besökare. Låt även en veterinär granska texter om smärta.
- Verifiera registrering, bekräftelsemejl, inloggning och återställning med ett testkonto. Prova kamera, mikrofon och delning på iPhone och Android. Kontrollera ett fjärde AI-försök i gästläge och ett bekräftat ägarkonto. Prova utan att skicka personuppgifter.
- Kontrollera att driftplanen medger kommersiell användning innan du säljer annonser. Byt ut exempel i `src/config/sponsors.ts` först efter överenskommelse. Behåll annonsmärkningen. Använd inga uppgifter om enskilda katter som målgruppsfilter.

## Kontrollera kostnader och behörigheter

- **Räkna med flera nätverk och konton.** Vid 1 000 separata gäst-IP-adresser som använder alla tre försök blir det 3 000 försök under en svensk kalenderdag. Inloggade har separata kvoter. Bekräftade ägarkonton på undantagslistan saknar appgräns. Ett försök kan kosta olika mycket beroende på modell, indata och svar.
- **Kontrollera det faktiska Google-projektet.** Öppna [Google AI Studio](https://aistudio.google.com/) för projektet som äger produktionsnyckeln. Kontrollera användning, faktureringsnivå och projektkvoter för både huvudmodellen och reservmodellerna i `src/config/ai.ts`. Sänk gränser där det går. Kontrollera kostnaden efter en liten testgrupp före bred spridning. En budgetvarning stoppar inte utgifter.
- **Vid oväntad trafik** kan du begränsa POST till `/api/analyze-image` och `/api/interpret` i Vercels brandvägg. Skydda även äldre driftsättningar. Om AI behöver stoppas helt, inaktivera KattKolls separata nyckel hos Google. En ändring av en Vercel-variabel kräver ny driftsättning och påverkar inte äldre byggen.
- **Kontrollera produktionsbehörigheterna.** Jämför aktiva RLS-regler med `supabase/family.sql` och `supabase/quota.sql`, samt `supabase/stats.sql` om statistik används. Testa med två egna konton att en läsare bara ser den delade katten och att den försvinner efter återkallad delning och omladdning. Kör aldrig om tabellskripten för att kontrollera en befintlig installation.
- **Håll servernycklar privata.** Kontrollera vilka som har tillgång till driftsmiljön och att ägarlistan bara innehåller dina bekräftade adresser. Använd separata testnycklar vid förhandsbyggen. RLS skyddar inte mot felaktig användning av Supabases hemliga servernyckel.

## Frivillig statistik

Statistiken är avstängd från början. Övriga funktioner kräver ingen ny SQL. För att aktivera den, kör [supabase/stats.sql](supabase/stats.sql) i rätt Supabase-projekt. Sätt sedan `KATTKOLL_STATS=true` i Vercels produktionsmiljö och bygg om. Använd den befintliga servervariabeln `SUPABASE_SECRET_KEY`.

Läs summor i Supabase SQL Editor med följande fråga.

```sql
select day, event, total
from public.daily_events
where day >= (now() at time zone 'Europe/Stockholm')::date - 29
order by day desc, event;
```

Varje sidladdning ger en sidvisning, även vid omladdning. Byte mellan appflikar räknas inte som sidvisning. Klick grupperas per placering med `click:home`, `click:result` och `click:journal`. Tabellen innehåller endast svensk kalenderdag, händelsenamn och antal. Serverns driftsloggar hanteras separat. Siffrorna är vägledande och kan påverkas av blockerare, bottar och upprepade klick. Använd dem inte som underlag för fakturering per klick. Begränsa förfrågningar till `/api/stats` vid missbruk.

## När domänen är klar

1. Koppla domänen i Vercel och verifiera DNS och HTTPS. Behåll den gamla adressen åtkomlig för användare med lokala profiler. Gästdata ligger kvar i webbläsaren på den gamla domänen. Uppmana gäster att skapa ett konto där och välja **Mitt konto → Kopiera gästprofiler** före en omdirigering.
2. Uppdatera Site URL och tillåtna omdirigeringsadresser i Supabase Auth. Ange den fullständiga adressen i `NEXT_PUBLIC_SITE_URL` och bygg om. Testa mejllänkar och eventuell Google-inloggning igen.
3. Kontrollera canonical, delningsbild, `/robots.txt` och `/sitemap.xml`. Verifiera domänen i Google Search Console och skicka in webbplatskartan.

## Förslag till inlägg i en kattgrupp

Kolla gruppens regler och fråga administratörerna före publicering om det behövs. Byt ut länken om domänen har ändrats.

> Jag har tre katter hemma och är fortfarande inte säker på vad alla deras mjau betyder. Så jag byggde KattKoll. 🐾
>
> Du kan prova att tolka en blick eller ett jamande och spara din egen tolkning i kattens ordbok. Jag är särskilt nyfiken på om era katter har ett eget ljud för ”öppna dörren så jag kan stå kvar här”.
>
> Det går att testa gratis utan konto, med tre AI-försök om dagen. AI:n kan gissa fel och ersätter aldrig en veterinär.
>
> https://kattkoll.vercel.app
>
> Vilket mjau känner du igen direkt hemma hos dig?

## Förhandsbilder

[Startsidan på mobil](docs/mobil.jpg) · [Startsidan på dator](docs/dator.jpg)
