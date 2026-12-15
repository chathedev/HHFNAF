import type { Metadata } from "next"
import { HashJump } from "./hash-jump"

// Integritetspolicy for harnosandshf.se (Charlie 2026-12-15): public, linked from the footer and
// from the chat window (#chatten). It also keeps the section for the internal Google integration
// HHF Control, whose consent screen points here. Keep it true to what the systems actually do:
// chat log 180 days (SERVERF assistant-log.js), visitor statistics 13 months (routes/analytics.js),
// server logs max 90 days (/etc/logrotate.d/harnosandshf-analytics, nginx, nginx-extra-sites),
// backups 12 months (lyrnet-backup), chat id and statistics id only in memory.

export const metadata: Metadata = {
  title: "Integritetspolicy",
  description: "Så behandlar Härnösands HF personuppgifter på harnosandshf.se, i chatten, i butiken och i föreningens verktyg.",
  alternates: { canonical: "/integritet" },
}

const UPDATED = "15 december 2026"

type Section = { id: string; title: string; body: React.ReactNode }

const mail = (
  <a href="mailto:kontakt@harnosandshf.se" className="font-semibold text-emerald-700 underline-offset-2 hover:underline">
    kontakt@harnosandshf.se
  </a>
)

const link = (href: string, text: string) => (
  <a href={href} className="font-semibold text-emerald-700 underline-offset-2 hover:underline">
    {text}
  </a>
)

const SECTIONS: Section[] = [
  {
    id: "ansvarig",
    title: "Vem är ansvarig",
    body: (
      <p>
        Härnösands Handbollsförening (Härnösands HF), org.nr 888000-3713, Härnösand, är personuppgiftsansvarig för
        behandlingen som beskrivs här. Policyn gäller harnosandshf.se, chatten, supporterbutiken och föreningens verktyg.
        Frågor om dina uppgifter och om dina rättigheter skickar du till {mail}.
      </p>
    ),
  },
  {
    id: "chatten",
    title: "Chatten (HHF-assistenten)",
    body: (
      <>
        <p>
          Chatten svarar på frågor om matcher, resultat, lag och träningar utifrån föreningens egna uppgifter. Den drivs av
          Kaldros, som behandlar uppgifterna för vår räkning. Svaren tas fram med AI och kan ibland bli fel, så kontrollera
          viktiga saker med ditt lag.
        </p>
        <ul>
          <li>
            <strong>Det här sparas:</strong> din fråga och svaret, tidpunkt, vilken sida du var på och om du använde mobil
            eller dator. Innan något sparas tar vi automatiskt bort e-postadresser, telefonnummer och personnummer.
          </li>
          <li>
            <strong>Ingen inloggning:</strong> chatten frågar inte efter ditt namn och kopplar inte frågorna till något konto.
            I stället för din IP-adress sparas en kod som byts varje dygn, och en kod för samtalet som byts varje gång sidan laddas om. Uppgifterna pekar alltså inte ut dig direkt, men
            det du själv skriver sparas. Skriv därför inte namn, kontaktuppgifter eller känsliga uppgifter om dig själv eller
            andra, till exempel om hälsa.
          </li>
          <li>
            <strong>Skydd mot missbruk:</strong> för att begränsa antalet frågor hålls IP-adressen i serverns minne i högst ett
            dygn. Den syns också i serverloggarna, se nedan.
          </li>
          <li>
            <strong>Spelare i svaren:</strong> chatten kan svara med uppgifter som står i matchprotokoll och förbundets
            tävlingssystem: spelares namn, tröjnummer, födelseår och matchstatistik som mål, för HHF och för motståndarlag.
            Den lämnar aldrig ut kontaktuppgifter, personnummer eller adresser.
          </li>
          <li>
            <strong>Varför:</strong> för att svara på din fråga, skydda tjänsten mot missbruk och se vad som frågas så att vi
            kan rätta fel och förbättra svaren. Den rättsliga grunden är föreningens berättigade intresse (artikel 6.1 f
            GDPR).
          </li>
          <li>
            <strong>Hur länge:</strong> frågor och svar sparas i 180 dagar och raderas sedan automatiskt. Det som visas i
            chattfönstret finns bara i din webbläsare tills du stänger fliken eller rensar chatten.
          </li>
          <li>
            <strong>Vem ser det:</strong> bara föreningens administratörer. Frågorna används inte för att träna AI-modeller
            och säljs aldrig.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "serverloggar",
    title: "Serverloggar",
    body: (
      <p>
        När du besöker webbplatsen eller använder chatten loggar våra servrar, som alla webbplatser, din IP-adress,
        tidpunkt, vilken sida som begärdes, varifrån du kom och vilken webbläsare du använder. Det behövs för säkerhet,
        felsökning, skydd mot missbruk och för att räkna besök. Den rättsliga grunden är föreningens berättigade intresse
        (artikel 6.1 f GDPR). Loggarna sparas i högst 90 dagar och raderas sedan automatiskt.
      </p>
    ),
  },
  {
    id: "statistik",
    title: "Besöksstatistik",
    body: (
      <>
        <p>
          Vi räknar besök på webbplatsen med en egen, enkel statistik för att se vilka sidor som används. Den använder inga
          cookies, sparar ingenting i din webbläsare och har ingen spårning från andra företag.
        </p>
        <ul>
          <li>
            <strong>Det här sparas:</strong> vilken sida du besöker och när, varifrån du kom (till exempel en länk från
            Instagram), typ av enhet, webbläsare, skärmbredd och ungefärligt land. IP-adressen sparas inte, bara en kod som
            byts varje dygn så att samma besökare inte räknas två gånger samma dag.
          </li>
          <li>
            <strong>Varför:</strong> föreningens berättigade intresse av att veta hur webbplatsen används och förbättra den
            (artikel 6.1 f GDPR).
          </li>
          <li>
            <strong>Hur länge:</strong> 13 månader, sedan raderas uppgifterna automatiskt.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "lagring-i-webblasaren",
    title: "Cookies och lagring i webbläsaren",
    body: (
      <p>
        Webbplatsen sätter inga cookies och använder ingen lagring i webbläsaren för reklam, statistik eller spårning. Det som
        sparas behövs för att sidorna ska fungera som du väntar dig: chattens innehåll om du har chattat och var du var på
        sidan, som försvinner när du stänger fliken, och var du senast var i matchflödet, som finns kvar tills du rensar det i
        webbläsarens inställningar.
      </p>
    ),
  },
  {
    id: "matcher-och-lag",
    title: "Matcher, resultat och lag",
    body: (
      <p>
        Webbplatsen visar matcher, resultat, tabeller och matchhändelser från förbundets tävlingssystem, lag, ledare och
        träningstider från föreningens lagsidor och bilder från föreningens Instagram. Där kan spelares namn, tröjnummer,
        födelseår och matchstatistik, ledares namn och roller samt bilder förekomma. Många spelare är barn och ungdomar, så
        vi visar bara det som redan står i matchprotokoll och på lagsidorna. Vi gör det för att berätta om föreningens
        verksamhet, vilket är föreningens berättigade intresse. Bilderna visas via vår egen server, så ditt besök skickas inte
        till Instagram. Vill du att ditt eller ditt barns namn eller bild tas bort, hör av dig till {mail} så ordnar vi det.
      </p>
    ),
  },
  {
    id: "kontakt",
    title: "När du kontaktar oss",
    body: (
      <p>
        Skriver du till oss via kontaktformuläret eller mejl behandlar vi ditt namn, din e-postadress och det du skriver för
        att kunna svara. Formuläret skickas som ett mejl till föreningen och sparas inte i någon databas. Uppgifterna sparas
        så länge ärendet pågår och därefter bara om det behövs, till exempel för föreningens bokföring. Den rättsliga grunden
        är föreningens berättigade intresse av att kunna svara dig.
      </p>
    ),
  },
  {
    id: "butiken",
    title: "Supporterbutiken",
    body: (
      <p>
        När du handlar i supporterbutiken behandlar vi ditt namn, din e-postadress, din beställning och, om du väljer
        leverans, din adress. Det behövs för att leverera det du köpt (avtal, artikel 6.1 b GDPR). Kvitton och underlag
        sparas i sju år eftersom bokföringslagen kräver det (rättslig förpliktelse, artikel 6.1 c GDPR). Betalningen sköts av
        en betaltjänstleverantör för kort och Swish, och vi får aldrig se dina kortuppgifter.
      </p>
    ),
  },
  {
    id: "mottagare",
    title: "Vilka som får ta del av uppgifterna",
    body: (
      <>
        <p>
          Uppgifterna behandlas av våra leverantörer för drift av webbplatsen och chatten, e-post, betalningar, en nätverkstjänst
          som skyddar och levererar webbplatsen och krypterad säkerhetskopiering. De får bara behandla uppgifterna för vår
          räkning och enligt våra instruktioner. Vi säljer aldrig personuppgifter och använder dem inte för reklam.
        </p>
        <p>
          Webbplatsen och chatten drivs på servrar inom EU och behandlingen i chatten sker inom EU. Nätverkstjänsten,
          e-postleverantören, betaltjänsten och lagringen av säkerhetskopior kan behandla uppgifter utanför EU/EES. Då skyddas
          de enligt GDPR, genom EU-kommissionens standardavtalsklausuler eller EU:s ramverk för dataskydd mellan EU och USA.
        </p>
        <p>
          Säkerhetskopior är krypterade och sparas i högst 12 månader. Uppgifter som raderats enligt tiderna ovan kan därför
          finnas kvar i en säkerhetskopia så länge innan den tas bort.
        </p>
      </>
    ),
  },
  {
    id: "rattigheter",
    title: "Dina rättigheter",
    body: (
      <>
        <p>
          Du har rätt att få veta vilka uppgifter vi har om dig, att få fel rättade, att få uppgifter raderade, att begränsa
          behandlingen, att få ut uppgifter du lämnat till oss och att invända mot behandling som bygger på berättigat
          intresse. Skriv till {mail}, så svarar vi inom en månad.
        </p>
        <p>
          Eftersom chatten och statistiken inte är kopplade till namn eller konto kan vi bara hitta dina frågor om du berättar
          ungefär när du skrev och vad du frågade. Då raderar vi dem. Inga beslut om dig fattas automatiskt.
        </p>
        <p>
          Är du missnöjd med hur vi behandlar dina uppgifter kan du klaga hos Integritetsskyddsmyndigheten (IMY),{" "}
          <a href="https://www.imy.se" target="_blank" rel="noopener noreferrer" className="font-semibold text-emerald-700 underline-offset-2 hover:underline">
            imy.se
          </a>
          . Läs också om {link("#chatten", "chatten")} och {link("#serverloggar", "serverloggarna")}.
        </p>
      </>
    ),
  },
  {
    id: "hhf-control",
    title: "HHF Control (föreningens interna verktyg)",
    body: (
      <p>
        HHF Control är ett internt verktyg som föreningen använder för att hantera sin egen Google Drive. Det kommer åt filer
        och mappar i föreningens Drive för att lista, läsa, skapa, ändra och ta bort dem och följa ändringar. Inga andra
        personers Google-konton ansluts och inga uppgifter samlas in från besökare. Uppgifterna hanteras på föreningens server,
        delas inte med tredje part, säljs inte och används inte för reklam eller för att träna AI-modeller. Åtkomsten kan
        återkallas när som helst i Google-kontots inställningar.
      </p>
    ),
  },
]

export default function IntegritetPage() {
  return (
    <div className="container px-4 md:px-6">
      <div className="mx-auto max-w-3xl pb-16">
        <HashJump />
        <div className="pb-8 pt-10 text-center md:pt-14">
          <p className="text-xs font-semibold uppercase tracking-[0.45em] text-emerald-600">Härnösands HF</p>
          <h1 className="mt-3 text-4xl font-black text-gray-900 md:text-5xl">Integritetspolicy</h1>
          <p className="mt-4 text-base leading-relaxed text-gray-600 md:text-lg">
            Så behandlar vi personuppgifter på harnosandshf.se, i chatten och i föreningens verktyg.
          </p>
          <p className="mt-2 text-sm text-gray-500">Senast uppdaterad {UPDATED}</p>
        </div>

        <nav aria-label="Innehåll" className="mb-8 flex flex-wrap justify-center gap-2">
          {SECTIONS.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="inline-flex min-h-[40px] items-center rounded-[3px] border border-gray-200 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 transition hover:border-emerald-600 hover:text-emerald-700"
            >
              {s.title.replace(/ \(.*\)$/, "")}
            </a>
          ))}
        </nav>

        <div className="space-y-4">
          {SECTIONS.map((s) => (
            <section
              key={s.id}
              id={s.id}
              aria-labelledby={`${s.id}-rubrik`}
              className="scroll-mt-28 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm md:p-7 [&_li]:pl-1 [&_p+p]:mt-3 [&_p]:text-[15px] [&_p]:leading-relaxed [&_p]:text-gray-700 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5 [&_ul]:text-[15px] [&_ul]:leading-relaxed [&_ul]:text-gray-700 [&_strong]:font-semibold [&_strong]:text-gray-900"
            >
              <h2 id={`${s.id}-rubrik`} className="mb-3 text-xl font-bold tracking-tight text-gray-900 md:text-2xl">
                {s.title}
              </h2>
              {s.body}
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
