import { dailyLimit } from "../../config/ai";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { Brand, Footer } from "../brand";
import { articles } from "../../config/articles";
import {
  contact,
  operator,
  information,
  infoSlugs,
  site,
} from "../../config/site";

export const dynamicParams = false;
export function generateStaticParams() {
  return [...articles.map(({ slug }) => slug), ...infoSlugs].map((slug) => ({
    slug,
  }));
}
type Props = { params: Promise<{ slug: string }> };
function lookup(slug: string) {
  const guide = articles.find((a) => a.slug === slug);
  const page = infoSlugs.find((key) => key === slug);
  const heading = guide?.title ?? (page && information[page]);
  if (!heading) notFound();
  return { guide, heading };
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { guide, heading } = lookup(slug);
  const title = heading + " – KattKoll",
    description = guide?.intro ?? heading + " för KattKoll.";
  const url = new URL("/" + slug, site).href;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: "KattKoll",
      locale: "sv_SE",
      type: guide ? "article" : "website",
      images: ["/svea.webp"],
    },
    twitter: {
      title,
      description,
      card: "summary_large_image",
      images: ["/svea.webp"],
    },
  };
}

function Information({ slug }: { slug: string }) {
  return (
    <>
      {slug === "kontakt" && (
        <>
          <p className="lead">
            Har du en fråga om KattKoll, ett förslag eller en produkt för
            kattägare?
          </p>
          <h2>Annonsplatser för kattföretag</h2>
          <p>
            Vi har högst tre platser i KattKoll. De finns på startsidan, efter
            bildanalysen och i loggboken. Alla annonser märks tydligt. Exempel
            visar hur ett kort kan se ut och innebär inget samarbete.
          </p>
          <p>
            Annonsörer påverkar aldrig AI-bedömningen. Vi skickar inga
            kattprofiler eller analysresultat till dem.
          </p>
        </>
      )}
      {slug === "integritet" && (
        <>
          {(!operator || !contact) && (
            <p>
              <strong>
                Utkast. Uppgifter om ansvarig och kontaktväg återstår inför
                lansering.
              </strong>
            </p>
          )}
          <h2>Dina uppgifter</h2>
          <p>
            Som gäst sparas profiler, loggbok och ordbok lokalt i webbläsaren
            tills du rensar webbplatsens data. Alla som använder samma
            webbläsarprofil kan se dem. Ett konto använder Supabase för
            inloggning, e-post och synkning. Sessionen sparas på enheten. Du
            väljer om gästprofiler ska kopieras över.
          </p>
          <p>
            En profilbild lagras med kattprofilen. Om du delar profilen får
            mottagaren läsa hela profilen med journal och ordbok. Ett bildkort
            skapas lokalt och skickas vidare först när du själv delar det.
          </p>
          <h2>När du använder AI</h2>
          <p>
            Vid analys skickas underlaget via vår server till Google Gemini. För
            bilder ingår fotot, situationen, din anteckning och valda
            profiluppgifter. Ljudtolkning använder klippet, situationen och upp
            till åtta tidigare ord. En jämförelse använder poäng, återkoppling,
            sammanhang och viktuppgifter.
          </p>
          <p>
            KattKoll sparar inga analysbilder eller ljudklipp i journalen.
            Textresultat kan sparas där. Undvik uppgifter om människor, privata
            samtal och bilder på andra. Googles hantering av underlaget beror på
            API-avtalet.
          </p>
          <h2>Drift, statistik och annonser</h2>
          <p>
            Vercel hanterar webbtrafiken och tekniska loggar kan innehålla
            IP-adresser. För dagsgränsen sparar vi en kod baserad på konto-id
            eller gästens IP-adress i Supabase. Äldre räknare tas bort vid nästa
            debiterade försök efter svensk midnatt.
          </p>
          <p>
            När statistik är aktiverad räknas sidvisningar och annonsklick per
            dag utan besökar-id i statistiktabellen. Vi använder inga
            annonskakor. När du följer en annonslänk gäller mottagarens
            integritetspolicy.
          </p>
          <h2>Dina rättigheter</h2>
          <p>
            Du kan begära tillgång, rättelse, begränsning eller radering,
            invända mot behandling och i vissa fall få ut dina uppgifter för
            överföring. Du kan lämna klagomål till Integritetsskyddsmyndigheten.
            Att rensa webbläsaren raderar inte kontodata i Supabase.
          </p>
        </>
      )}
      {slug === "villkor" && (
        <>
          <h2>Observation och nyfikenhet</h2>
          <p>
            KattKoll är ett stöd för kattägare. AI kan misstolka både ljud och
            bilder. Tjänsten ställer inga diagnoser och ersätter aldrig
            veterinär. Sök vård vid oro och vänta aldrig på en analys i en akut
            situation.
          </p>
          <h2>Ansvarsfull användning</h2>
          <p>
            Använd bara material du har rätt att dela. Håll kontot privat,
            undvik personuppgifter i journalen och välj noga vem som får läsa
            den. Stör aldrig katten för att ta en bild eller spela in ett ljud.
          </p>
          <h2>Tillgång</h2>
          <p>
            {dailyLimit} kostnadsfria AI-försök per dag delas mellan
            funktionerna. Även ett misslyckat försök hos AI-leverantören kan
            räknas. Försök inte kringgå gränserna. Spara en egen kopia av viktig
            information eftersom åtkomst och lagring kan påverkas av
            driftavbrott.
          </p>
        </>
      )}
      <h2>
        {slug === "integritet"
          ? "Personuppgiftsansvarig och kontakt"
          : "Kontakt"}
      </h2>
      {operator && <p>{operator}</p>}
      <p>
        {contact ? (
          <a href={"mailto:" + contact}>{contact}</a>
        ) : (
          "Kontaktadressen kommer att publiceras här."
        )}
      </p>
    </>
  );
}

const tools = {
  analysera: "Analysera din katt",
  dialekt: "Tolka ett mjau",
  loggbok: "Öppna loggboken",
};
export default async function Page({ params }: Props) {
  const { slug } = await params;
  const { heading, guide } = lookup(slug);
  return (
    <div className="public-site">
      <header className="wrap masthead">
        <Brand />
        <a className="action solid" href="/#analysera">
          Öppna appen
        </a>
      </header>
      <main className="wrap reading">
        <a className="kicker" href={guide ? "/#kattkunskap" : "/#start"}>
          ← {guide ? "Kattkunskap" : "Startsidan"}
        </a>
        <h1>{heading}</h1>
        {guide ? (
          <>
            <p className="lead">{guide.intro}</p>
            {guide.sections.map(([title, text]) => (
              <section key={title}>
                <h2>{title}</h2>
                <p>{text}</p>
              </section>
            ))}
            {["feline-grimace-scale", "hur-vet-man-om-katten-har-ont"].includes(
              slug,
            ) && (
              <p>
                Läs mer hos{" "}
                <a href="https://www.felinegrimacescale.com/">
                  forskarna bakom Feline Grimace Scale
                </a>
                .
              </p>
            )}
            <a className="action solid" href={"/#" + guide.tool}>
              {tools[guide.tool]}
              <ArrowRight size={18} />
            </a>
            <p>
              KattKoll ersätter inte veterinär. Kontakta veterinär om du är
              orolig för din katt.
            </p>
          </>
        ) : (
          <Information slug={slug} />
        )}
      </main>
      <Footer />
    </div>
  );
}
