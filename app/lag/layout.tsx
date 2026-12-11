import type { Metadata } from "next"

// Serpa (SEO): this page's own title and description. The site-wide default in app/layout.tsx is the same on every page otherwise.
export const metadata: Metadata = {
  title: { absolute: "Våra lag – handboll i Härnösand | Härnösands HF" },
  description: "Härnösands HF har lag från ungdom till seniorer: dam, herr och ungdomslag. Hitta ditt lag och läs om träningstider och ledare.",
  alternates: { canonical: "https://www.harnosandshf.se/lag" },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
