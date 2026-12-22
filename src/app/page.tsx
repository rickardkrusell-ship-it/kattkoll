import {
  ArrowRight,
  AudioLines,
  Camera,
  Check,
  Heart,
  Plus,
  PawPrint,
} from "lucide-react";
import { dailyLimit } from "../config/ai";
import Home from "./dashboard";
import { Footer } from "./brand";
import { Sponsor } from "./sponsor";
import { articles } from "../config/articles";

const tools = [
  [
    "blick",
    "Analysera en bild",
    "Se vad öron, ögon och morrhår kan säga om hur din katt mår.",
    "analysera",
  ],
  [
    "mjau",
    "Tolka ett mjau",
    "Spela in ett jamande och bygg en egen ordbok för just din katt.",
    "dialekt",
  ],
  [
    "bok",
    "Följ vardagen",
    "Spara vikt, vanor och små förändringar i kattens loggbok.",
    "loggbok",
  ],
  [
    "vanner",
    "Samla dina katter",
    "Ge varje katt en egen profil och dela den med familjen.",
    "profil",
  ],
];
const questions = [
  [
    "Är KattKoll gratis?",
    `Ja. Du har ${dailyLimit} AI-försök per dag för bilder, ljud och jämförelser tillsammans. Gränsen fylls på vid svensk midnatt. Som gäst delar du gränsen med andra på samma IP-adress. Du kan alltid skriva i loggboken och ordboken.`,
  ],
  [
    "Behöver jag skapa ett konto?",
    "Nej, prova direkt som gäst. Då sparas dina katter i den här webbläsaren. Med ett konto kan du kopiera över dina gästprofiler under Mitt konto och nå dem från fler enheter.",
  ],
  [
    "Hur tar jag en bra bild?",
    "Välj en stund när katten är vaken och vilar ostört. Fota framifrån i jämnt dagsljus utan blixt. Få med hela ansiktet, båda öronen och axlarna.",
  ],
  [
    "Hur vet man om en katt har ont eller är stressad?",
    "Lägg märke till om katten gömmer sig, äter mindre eller rör sig annorlunda. Ett ansiktsuttryck räcker inte för att avgöra orsaken. Även en katt med låg AI-poäng kan ha ont. Kontakta veterinär vid oro.",
  ],
  [
    "Kan AI verkligen översätta jamanden?",
    "AI:n föreslår en möjlig tolkning utifrån ljudet, situationen och din ordbok. Du kan ändra förslaget och spara det som stämmer för din katt.",
  ],
  [
    "Kan jag ha flera katter?",
    "Ja. Välj Lägg till katt i appen. Varje katt har sin egen loggbok och dialekt. Med ett konto kan du också ge en familjemedlem läsåtkomst till en kattprofil.",
  ],
  [
    "Vad händer med mina bilder och ljud?",
    "När du ber om en analys skickas underlaget till Google Gemini via KattKolls server. Själva analysbilden och ljudklippet sparas inte i loggboken. En profilbild som du själv lägger till sparas med profilen.",
  ],
];

export default function Page() {
  return (
    <Home>
      <div className="wrap welcome">
        <div className="intro">
          <div className="kicker">
            <PawPrint size={18} fill="currentColor" /> För nyfikna kattägare
          </div>
          <h1>
            Vad försöker
            <br />
            din katt{" "}
            <em>
              berätta?
              <svg aria-hidden viewBox="0 0 270 18" preserveAspectRatio="none">
                <path
                  fill="currentColor"
                  d="M3 13Q106 -7 232 6Q286 14 255 13Q138 3 10 17Q-5 19 3 13"
                />
              </svg>
            </em>
          </h1>
          <p>
            En blick, ett mjau eller en ny vana? KattKoll hjälper dig att tolka
            din katts uttryck med AI och följa hur den mår över tid.
          </p>
          <div className="actions">
            <a className="action solid" href="#analysera">
              <Camera />
              Analysera din katt
            </a>
            <a className="action" href="#dialekt">
              <AudioLines />
              Tolka ett mjau
            </a>
          </div>
          <div className="free">
            <Check size={17} strokeWidth={3} />
            {dailyLimit} gratis AI-analyser om dagen <span>·</span> Inget konto
            krävs
          </div>
        </div>
        <div className="portrait">
          <img
            fetchPriority="high"
            src="/svea.webp"
            width="1254"
            height="1254"
            alt="Svea, en långhårig sköldpaddsfärgad katt, tittar in i kameran."
          />
          <div aria-hidden className="bubble">
            Mjau?
            <Heart fill="currentColor" />
          </div>
          <svg
            className="ticks"
            aria-hidden
            viewBox="0 0 80 74"
            fill="none"
            stroke="currentColor"
            strokeWidth="6"
            strokeLinecap="round"
          >
            <path d="M11 18Q24 29 38 44 M50 6L57 32 M6 56L30 62" />
          </svg>
        </div>
      </div>
      <section id="funktioner" className="tint band">
        <div className="wrap">
          <h2>Så funkar KattKoll</h2>
          <div className="features">
            {tools.map(([image, title, body, tab]) => (
              <a key={tab} href={"#" + tab}>
                <img
                  src={"/" + image + ".webp"}
                  alt=""
                  width="110"
                  height="110"
                />
                <h3>{title}</h3>
                <p>{body}</p>
                <ArrowRight aria-hidden size={20} />
              </a>
            ))}
          </div>
        </div>
      </section>
      <div className="wrap partner">
        <Sponsor slot="home" />
      </div>
      <div className="wrap story band">
        <section>
          <div className="kicker">
            <Heart size={18} /> Bakom KattKoll
          </div>
          <h2>Det började med tre katter</h2>
          <p>
            Jag har tre katter. När någon av dem jamar undrar jag ibland om det
            betyder ”följ med”, ”öppna dörren” eller bara ”du sitter på min
            plats”.
          </p>
          <p>
            Jag byggde KattKoll för att lära känna deras små egenheter och
            lättare upptäcka när något förändras. Kanske lär du dig något nytt
            om din katt också.
          </p>
        </section>
        <section>
          <h2>Lite vetenskap bakom morrhåren</h2>
          <p>
            Bildanalysen hämtar inspiration från Feline Grimace Scale. Skalan
            använder fem delar av kattens ansikte och huvud för att bedöma
            tecken på akut smärta.
          </p>
          <h3>Viktigt att veta</h3>
          <p>
            KattKoll är ett observationsstöd. AI:n kan ha fel och bedömningen är
            inte kliniskt validerad. Kontakta alltid veterinär om du är orolig,
            oavsett poäng.
          </p>
          <a className="more" href="/feline-grimace-scale">
            Läs om skalan <ArrowRight size={17} />
          </a>
        </section>
      </div>
      <section id="kattkunskap" className="tint band">
        <div className="wrap">
          <h2>Kattkunskap</h2>
          <div className="guides">
            {articles.map(({ slug, title }) => (
              <a key={slug} href={"/" + slug}>
                {title}
                <ArrowRight size={18} />
              </a>
            ))}
          </div>
        </div>
      </section>
      <section className="wrap band questions" id="fragor">
        <h2>Vanliga frågor</h2>
        {questions.map(([q, a]) => (
          <details key={q}>
            <summary>
              {q}
              <Plus size={20} />
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </section>
      <Footer />
    </Home>
  );
}
