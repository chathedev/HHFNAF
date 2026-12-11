import type { Metadata } from "next"

// Serpa (SEO): this page's own title and description. The site-wide default in app/layout.tsx is the same on every page otherwise.
export const metadata: Metadata = {
  title: { absolute: "Matcher och resultat | Härnösands HF" },
  description: "Kommande matcher, live-resultat och resultat för Härnösands HF:s lag. Följ A-laget och ungdomslagen i handbollen i Härnösand.",
  alternates: { canonical: "https://www.harnosandshf.se/matcher" },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
