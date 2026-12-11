import type { Metadata } from "next"

// Serpa (SEO): this page's own title and description. The site-wide default in app/layout.tsx is the same on every page otherwise.
export const metadata: Metadata = {
  title: { absolute: "Serietabeller och ställning | Härnösands HF" },
  description: "Serietabeller och ställning för Härnösands HF:s lag i handbollsserierna. Se tabellplacering för dam-, herr- och ungdomslagen.",
  alternates: { canonical: "https://www.harnosandshf.se/tabeller" },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
