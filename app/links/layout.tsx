import type { Metadata } from "next"

// Serpa (SEO): this page's own title and description. The site-wide default in app/layout.tsx is the same on every page otherwise.
export const metadata: Metadata = {
  title: { absolute: "Snabblänkar | Härnösands HF handboll" },
  description: "Snabblänkar till Härnösands HF:s viktigaste sidor: hem, matcher, lag, kontakt och föreningens sociala medier.",
  alternates: { canonical: "https://www.harnosandshf.se/links" },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
