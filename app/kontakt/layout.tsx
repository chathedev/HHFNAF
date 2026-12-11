import type { Metadata } from "next"

// Serpa (SEO): this page's own title and description. The site-wide default in app/layout.tsx is the same on every page otherwise.
export const metadata: Metadata = {
  title: { absolute: "Kontakta Härnösands HF | Handboll i Härnösand" },
  description: "Kontakta Härnösands HF med frågor om föreningen, lagen och att börja träna handboll. Skicka ett meddelande eller läs vanliga frågor.",
  alternates: { canonical: "https://www.harnosandshf.se/kontakt" },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
