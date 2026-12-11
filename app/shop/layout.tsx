import type { Metadata } from "next"

// Serpa (SEO): this page's own title and description. The site-wide default in app/layout.tsx is the same on every page otherwise.
export const metadata: Metadata = {
  title: { absolute: "HHF Butiken – supporterprylar | Härnösands HF" },
  description: "HHF Butiken: mössor och supporterprylar från Härnösands HF. Stöd handbollsföreningen i Härnösand när du bär klubbens färger.",
  alternates: { canonical: "https://www.harnosandshf.se/shop" },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
