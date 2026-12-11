import type { Metadata } from "next"

// Serpa (SEO): this page's own title and description. The site-wide default in app/layout.tsx is the same on every page otherwise.
export const metadata: Metadata = {
  title: { absolute: "Partners till Härnösands HF | Företag som stöttar" },
  description: "Företagen som stöttar Härnösands HF: diamant-, platina-, guld- och silverpartner. Bli en del av handbollsföreningens partnerfamilj.",
  alternates: { canonical: "https://www.harnosandshf.se/partners" },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
