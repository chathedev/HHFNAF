import type { Metadata } from "next"

// Integritetspolicy for the internal Google integration "HHF Control". It exists only so the
// Google consent screen has a policy URL (Charlie 2026-12-11). Hidden on purpose: noindex, not
// linked from anywhere, not in the sitemap and not in robots.txt. Do not link it.
export const metadata: Metadata = {
  title: "Integritetspolicy | HHF Control",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
}

export default function IntegritetPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-16 text-neutral-900">
      <h1 className="mb-2 text-3xl font-bold">Integritetspolicy för HHF Control</h1>
      <p className="mb-8 text-sm text-neutral-500">Härnösands HF, senast uppdaterad 11 december 2026</p>

      <h2 className="mb-2 mt-8 text-xl font-semibold">Vad HHF Control är</h2>
      <p className="mb-4">
        HHF Control är ett internt verktyg som Härnösands HF använder för att hantera föreningens egna
        Google Drive. Det används bara av föreningen, på föreningens eget Google-konto, och är inte en tjänst
        för allmänheten.
      </p>

      <h2 className="mb-2 mt-8 text-xl font-semibold">Vilka uppgifter som används</h2>
      <p className="mb-4">
        Verktyget kommer åt filer och mappar i föreningens Google Drive för att kunna lista, läsa, skapa,
        ändra och ta bort dem samt följa ändringar. Inga andra personers Google-konton ansluts och inga
        uppgifter samlas in från besökare på webbplatsen.
      </p>

      <h2 className="mb-2 mt-8 text-xl font-semibold">Hur uppgifterna behandlas</h2>
      <p className="mb-4">
        Uppgifterna hanteras på föreningens egen server. De delas inte med tredje part, säljs inte och används
        inte för reklam eller för att träna AI-modeller. Åtkomstnyckeln lagras skyddad av strikta filbehörigheter
        på servern och kan återkallas när som helst i Google-kontots inställningar.
      </p>

      <h2 className="mb-2 mt-8 text-xl font-semibold">Kontakt</h2>
      <p className="mb-4">
        Frågor om hur uppgifter hanteras skickas till{" "}
        <a className="underline" href="mailto:management@harnosandshf.se">management@harnosandshf.se</a>.
      </p>
    </main>
  )
}
