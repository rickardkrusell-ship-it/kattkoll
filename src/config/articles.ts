type Guide = {
  slug: string;
  title: string;
  intro: string;
  sections: [string, string][];
  tool: "analysera" | "dialekt" | "loggbok";
};
export const articles: Guide[] = [
  {
    slug: "hur-vet-man-om-katten-har-ont",
    title: "Hur vet man om katten har ont?",
    intro:
      "Katten som alltid brukade hoppa upp i fönstret sitter plötsligt kvar på golvet. Sådana små förändringar kan vara värda att lägga märke till.",
    tool: "loggbok",
    sections: [
      [
        "Jämför med en vanlig dag",
        "Äter katten som vanligt? Tar den en omväg för att komma upp i soffan, tvättar sig mindre eller drar sig undan? Skriv ned vad du ser och när det började. En förändring kan ha flera orsaker.",
      ],
      [
        "Titta när katten är vaken",
        "Ögon som knips ihop och ett huvud som hålls lågt kan synas vid smärta. En sömnig katt kan se likadan ut. Låt katten vara i fred och försök aldrig provocera fram en reaktion.",
      ],
      [
        "När det är bråttom",
        "Kontakta veterinär om du misstänker smärta. Om katten har svårt att andas, kollapsar eller försöker kissa utan att det kommer urin behöver den akut veterinärvård. Vänta inte på en AI-analys.",
      ],
    ],
  },
  {
    slug: "varfor-jamar-min-katt",
    title: "Varför jamar min katt?",
    intro:
      "Ett kort mjau vid ytterdörren kan vara en hälsning. Samma ljud framför en stängd dörr kan vara en uppmaning att öppna.",
    tool: "dialekt",
    sections: [
      [
        "Följ det som händer sedan",
        "Om katten jamar vid skålen, titta på vad den gör när du närmar dig. Börjar den äta, stryker den sig mot dig eller går den vidare till en annan plats? Det ger fler ledtrådar än ljudet ensamt.",
      ],
      [
        "Så fungerar din personliga dialektordbok",
        "Spela in upp till 15 sekunder utan andra röster. Beskriv situationen och skriv din egen tolkning eller ändra AI:ns förslag. Jämför flera tillfällen innan du bestämmer vad ljudet brukar betyda.",
      ],
      [
        "När rösten ändras",
        "Om katten plötsligt jamar mer, låter hes eller verkar besvärad är det klokt att ringa veterinär. Ett nytt ljud kan vara ett tecken på obehag.",
      ],
    ],
  },
  {
    slug: "varfor-spinner-katter",
    title: "Varför spinner katter?",
    intro:
      "Många katter spinner när de ligger nära någon de tycker om. Men spinnandet kan också höras hos en rädd eller sjuk katt.",
    tool: "loggbok",
    sections: [
      [
        "Läs hela kroppen",
        "En katt som lutar sig in mot handen, har mjuk kropp och själv söker kontakt verkar ofta trivas. Om kroppen blir spänd eller katten vänder sig bort, ge den utrymme.",
      ],
      [
        "Ta en liten paus",
        "Prova att sluta klappa en stund. Om katten buffar mot handen kan den vilja fortsätta. Låt den själv välja om den vill gå.",
      ],
      [
        "Spinnande utesluter inte smärta",
        "Lägg märke till aptit, rörelse och toalettvanor även om katten spinner. Sök veterinärhjälp vid förändringar som oroar dig.",
      ],
    ],
  },
  {
    slug: "kattens-svans",
    title: "Vad säger kattens svans?",
    intro:
      "Titta på svansen när katten hälsar, spanar på en fågel eller ligger i ditt knä. Samma svansrörelse kan ha olika betydelse i olika situationer.",
    tool: "loggbok",
    sections: [
      [
        "Rakt upp i hallen",
        "En upprätt svans, ibland med en liten böj längst ut, ses ofta när katten kommer fram för att hälsa. Låt katten ta sista steget till kontakt.",
      ],
      [
        "När svanstippen börjar röra sig",
        "En liten ryckning kan följa intensiv koncentration under lek. Om svansen i stället slår allt hårdare medan du klappar katten kan det vara dags att pausa.",
      ],
      [
        "Stor och burrig",
        "En uppburrad svans och krökt rygg kan följa en överraskning. Backa undan, minska ljud omkring katten och se till att den kan gå därifrån.",
      ],
    ],
  },
  {
    slug: "hur-visar-katter-karlek",
    title: "Hur visar katter kärlek?",
    intro:
      "En del katter kryper upp under hakan. Andra väljer fåtöljen bredvid dig varje kväll. Båda kan söka din närhet.",
    tool: "loggbok",
    sections: [
      [
        "Små hälsningar",
        "När en katt stryker kinden mot benet lämnar den doft och tar kontakt. Ett huvud mot handen kan vara en inbjudan till en stunds sällskap.",
      ],
      [
        "Prova en långsam blinkning",
        "Sitt en bit bort, slappna av i blicken och slut ögonen långsamt en kort stund. Titta sedan lite åt sidan. En del katter blinkar tillbaka.",
      ],
      [
        "Låt katten bestämma avståndet",
        "En synlig mage betyder inte alltid att katten vill bli klappad där. Lägg märke till hur katten själv brukar be om kontakt och vilka stunder den väljer att stanna kvar.",
      ],
    ],
  },
  {
    slug: "katten-jamar-pa-natten",
    title: "Varför jamar katten på natten?",
    intro:
      "Klockan är fyra och någon har mycket att säga. Börja med att skilja på en välkänd morgonrutin och en plötslig förändring.",
    tool: "dialekt",
    sections: [
      [
        "Anteckna tid och plats",
        "Händer det alltid före frukost, vid samma fönster eller på väg till lådan? Kolla att katten har vatten, en ren låda och en lugn plats att vila.",
      ],
      [
        "Prova en kvällsrutin",
        "För en frisk och pigg katt kan en kort jaktlek följd av en del av den vanliga kvällsmaten passa bra. Ändra en sak i taget så blir det lättare att se vad som hjälper.",
      ],
      [
        "Ta nya nattljud på allvar",
        "Om katten börjar ropa på nätterna, verkar förvirrad eller ändrar mat- eller toalettvanor bör du kontakta veterinär. Det gäller särskilt äldre katter.",
      ],
    ],
  },
  {
    slug: "ai-och-katter",
    title: "Kan AI förstå katter?",
    intro:
      "AI kan beskriva en bild eller föreslå varför ett mjau hörs just nu. Vad katten faktiskt upplever går inte att läsa av med säkerhet.",
    tool: "analysera",
    sections: [
      [
        "Det som syns i en bild",
        "KattKoll ber AI:n beskriva bland annat öron och ögon. Motljus, mörk päls eller ett foto mitt i en blinkning kan göra bedömningen missvisande.",
      ],
      [
        "Ett mjau är ingen mening",
        "I Dialekt utgår förslaget från ljudet, situationen och upp till åtta ord ur kattens ordbok. Om katten går till leksakslådan när AI:n föreslår mat kan du skriva din egen tolkning.",
      ],
      [
        "Använd din egen kännedom",
        "En siffra från ett foto kan aldrig utesluta sjukdom. Följ kattens aptit, aktivitet och vanor. Ring veterinär om du är orolig.",
      ],
    ],
  },
  {
    slug: "feline-grimace-scale",
    title: "Vad är Feline Grimace Scale?",
    intro:
      "Feline Grimace Scale är ett verktyg utvecklat vid Université de Montréal för att bedöma tecken på akut smärta hos katter.",
    tool: "analysera",
    sections: [
      [
        "Fem delar av uttrycket",
        "Skalan tar hänsyn till öronens läge, hur mycket ögonen knips ihop, spänning runt nospartiet, morrhårens riktning och huvudets position i förhållande till skuldrorna.",
      ],
      [
        "Varför spelar ögonblicket roll?",
        "En katt som sover, äter eller tvättar sig kan hålla huvudet lågt och ögonen slutna av helt naturliga skäl. Observera katten vaken och ostörd.",
      ],
      [
        "Hur ska jag läsa KattKolls poäng?",
        "KattKolls AI hämtar inspiration från skalan. Appens poäng för möjliga tecken på smärta eller stress är en egen, kliniskt ovaliderad uppskattning. Originalskalan gäller akut smärta. Använd aldrig appens poäng för att fatta beslut om behandling.",
      ],
    ],
  },
];
