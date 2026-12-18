# KattKoll
- All UI-text, alla felmeddelanden och AI-svar ska vara på svenska. Skriv kod, kommentarer och variabelnamn på engelska.
- Använd Next.js med App Router, TypeScript och Tailwind CSS.
- Utgå från mobilen. Håll stilen lugn och skandinavisk med varm off-white (#FAF8F5), skogsgrön accent (#1B4332), mjuka kort och tydlig bottennavigering.
- Alla AI-anrop ska gå via Next.js API-rutter på servern (/api/...). Exponera aldrig API-nycklar i klientkod.
- Komprimera alltid bilder i klienten före överföring till API:et. Använd max 1024 px på längsta sidan och JPEG-kvalitet 0.8 för att undvika tidsgränser och för stora nyttolaster på iOS och Android.
- Använd Google Gemini (i första hand gemini-2.5-flash) för bildanalys. Läs GEMINI_API_KEY enbart på servern.
