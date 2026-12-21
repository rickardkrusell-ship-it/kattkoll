# KattKoll

Använd Node.js 22 eller 24. Kör `npm ci`, kopiera `.env.local.example` till `.env.local` och ange GEMINI_API_KEY där. Starta med `npm run dev` och öppna http://localhost:3000. Verifiera med `npm run build` och kör produktionen med `npm start`.

Bilden skalas till högst 1024 px och skickas som JPEG tillsammans med profil och sammanhang via servern till Google Gemini (i första hand gemini-2.5-flash). Analysbilder sparas inte i loggboken. AI-bedömningen är osäker och ersätter inte veterinärvård.

Manifest och ikoner ingår. Använd HTTPS på mobil. Analysen kräver nätverk. Aktivera dagsgränsen enligt instruktionerna nedan före driftsättning.


Vid HTTP 404 kontrollerar servern Googles modellista för samma nyckel. Om en kompatibel modell stöder generateContent görs högst ett nytt analysförsök med gemini-3.5-flash-lite eller i andra hand gemini-3.1-flash-lite. Modellernas priser och kvoter kan skilja sig. Ingen extra miljövariabel behövs.

## Konton och synkronisering

1. För ett nytt projekt, skapa ett Supabase-projekt i valfri region. Kör [supabase/family.sql](supabase/family.sql) en gång i SQL Editor. Det är en fristående migrering. Den tidigare schema.sql är ett separat utkast och används inte av appen.
2. Ange https://kattkoll.vercel.app som Site URL i Authentication → URL Configuration. Lägg till http://localhost:3000 för lokal utveckling. Aktivera e-post med bekräftelse och anpassa mallarna för Magic Link och Confirm signup till svenska. Behåll länken `{{ .ConfirmationURL }}`. Konfigurera egen SMTP för mejl till externa användare.
3. Google-knappen visas när Google är aktiverat. Aktivera vid behov Google i Authentication → Providers. Ange Supabases callback-adress som tillåten omdirigering för OAuth-klienten i Google Cloud. Lägg klient-id och hemlighet i Supabase.
4. KattKolls publika Supabase-adress och publishable-nyckel finns i src/books.ts. Klienten behöver inga extra Vercel-variabler. För ett annat projekt, ange både NEXT_PUBLIC_SUPABASE_URL och NEXT_PUBLIC_SUPABASE_ANON_KEY (publik publishable- eller anon-nyckel) i Vercel för Production och bygg om. Använd aldrig service_role i klienten. Behåll GEMINI_API_KEY på servern.
5. Kontrollera inloggning, synk på två enheter och delning med ett andra bekräftat konto. Läsning uppdateras när sidan blir synlig och var 45:e sekund på aktiv sida. En redan läst kopia kan inte återkallas.

Varje katt har en versionskontrollerad journal i cat_books med profilbild, uppgifter, analyser, observationer och ordbok. Gränsen är 4 MB JSON per katt. Vid skrivkonflikt behöver användaren ladda om. Ägaren delar hela journalen under Profil med ett befintligt konto. Familjemedlemmar får läsbehörighet via cat_readers och RLS.

## Gästläge och integritet

Som gäst fungerar lagringen lokalt i samma webbläsare och på samma domän. Tidigare gästloggar grupperas efter sparat namn vid första besöket. Gamla lagringsnycklar lämnas kvar. Under Mitt konto går det att kopiera gästprofiler som inte redan finns i kontot. Den lokala kopian finns kvar och synkas inte med kontot. Använd inte gästläge på en delad enhet för privata uppgifter.

Viktkurvan och poängdiagrammet visar upp till 12 värden i tidsordning med jämnt avstånd. Jämför med AI skickar upp till tio daterade poäng med situation och feedback samt tio vikter. Ljudtolkning skickar ett kort WAV-klipp med situation och upp till åtta ord ur kattens ordbok. Båda använder /api/interpret och Google Gemini på begäran. Klippet lagras inte i journalen. Kontrollera förslag innan du sparar. Ljudtolkningar är hypoteser och poäng är inga diagnoser.

Kör `npm test` för att verifiera läsbehörigheter, skydd mot vidare delning och återkallad åtkomst i en isolerad PostgreSQL-miljö med simulerade Supabase-användare.

## Aktivera dagsgränsen före publicering

1. Kör [supabase/quota.sql](supabase/quota.sql) i SQL Editor i samma projekt som KattKoll. Tabellen har RLS och endast serverrollen kan anropa kvotfunktionen.
2. Skapa en separat hemlig Supabase-nyckel under Project Settings → API Keys → Secret keys. Spara den som `SUPABASE_SECRET_KEY` i Vercel för Production. Använd en nyckel med prefixet `sb_secret_`. Den har omfattande behörighet. Lägg aldrig värdet i Git, chatten eller en NEXT_PUBLIC-variabel. Använd ett separat projekt för externa förhandsbyggen.
3. Ange `UNLIMITED_AI_EMAILS` i samma miljö, exempelvis `agare@example.org,andra@example.org`. Tom lista ger inga undantag. Endast en bekräftad e-postadress från Supabase Auth ger undantag. Logga in för att använda det. Behåll GEMINI_API_KEY.
4. Publicera om. Testa räknaren som gäst och sedan med ett ägarkonto. Saknas databaskoppling till kvoten stoppas begränsade anrop med HTTP 503 innan något skickas till Gemini.

Bild, ljud och trendjämförelse delar tre försök per svensk kalenderdag. En plats tas före Gemini-anropet även om Gemini senare ger fel eller avstår. Modellbyte efter 404 inom samma försök kostar ingen extra plats. Status på /api/quota kostar ingen plats. Inloggade räknas per konto, gäster per IP på Vercel. Lokalt delar gäster samma kvot. Databasen får bara ett HMAC-värde, datum och antal. Äldre rader städas vid nästa kvotuttag. Nyckelrotation ändrar HMAC och därmed räknare.

Detta är ingen global utgiftsgräns. Flera nätverk eller konton ger separata kvoter. Sätt även projektkvoter hos Google och skydda äldre Vercel-deployments innan du delar länken brett.

## Synlighet och annonser

NEXT_PUBLIC_SITE_URL kan ange den riktiga publika adressen. Annars används Vercels produktionsadress om tillgänglig och därefter https://kattkoll.vercel.app. Kontrollera robots.txt och sitemap.xml efter domänbyte. I src/config/sponsors.ts ligger tre exempel utan affiliate-id. Byt destination och text och sätt example till false när avtal finns. Märkningen Annons finns kvar.

## Startsidan och lanseringen

Gäster möts av startsidan. Inloggade kommer direkt till sina profiler. Länka direkt till bild, ljud, loggbok eller profil med `/#analysera`, `/#dialekt`, `/#loggbok` eller `/#profil`. Logotypen går till `/#start`. De åtta guiderna i `src/config/articles.ts` får egna statiska sidor, delningsmetadata och poster i webbplatskartan.

Delningskortet skapas lokalt från den komprimerade bilden och det aktuella resultatet. Granska text och foto innan delning. Vid 0 poäng och utan identifierade varningsord kan en påhittad replik visas. Vid 1–3 poäng eller varningsord används neutral text. Från 4 poäng döljs kortet och från 7 poäng döljs även annonsen under resultatet. Detta är presentationsval och inga medicinska gränsvärden. Textfiltret kan missa nyanser.

Se [checklistan för lansering](LANSERING.md) för kontaktuppgifter, frivillig statistik, domänbyte och förslag på inlägg.
