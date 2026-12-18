# KattKoll

Använd Node.js 22 eller 24. Kör `npm ci`, kopiera `.env.local.example` till `.env.local` och ange GEMINI_API_KEY där. Starta med `npm run dev` och öppna http://localhost:3000. Verifiera med `npm run build` och kör produktionen med `npm start`.

Bilden skalas till högst 1024 px och skickas som JPEG tillsammans med profil och sammanhang via servern till Google Gemini (i första hand gemini-2.5-flash). Loggbok och profil lagras i webbläsaren utan bilder. AI-bedömningen är osäker och ersätter inte veterinärvård.

Manifest och ikoner ingår. Använd HTTPS på mobil. Analysen kräver nätverk. Inför publik drift behöver API-rutten åtkomstkontroll och anropsbegränsning för att skydda API-budgeten.

Dialekt är en förhandsvy. Supabase behövs inte ännu. SQL-filen förbereder tabeller med RLS och kommenterade ägarregler för nästa steg.

Vid HTTP 404 kontrollerar servern Googles modellista för samma nyckel. Om en kompatibel modell stöder generateContent görs högst ett nytt analysförsök med gemini-3.5-flash-lite eller i andra hand gemini-3.1-flash-lite. Modellernas priser och kvoter kan skilja sig. Ingen extra miljövariabel behövs.
