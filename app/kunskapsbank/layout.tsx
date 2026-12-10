import type { Metadata } from "next"
import { Header } from "@/components/header"
import Footer from "@/components/footer"
import { headers } from "next/headers"
import { KbNav } from "@/components/kunskapsbank/kb-nav"
import { ekonomiVisible } from "@/lib/kunskapsbank-data"
import { guidesVisible } from "@/lib/kunskapsbank-guides"

// The knowledge base: the website's own header, footer and chat widget (mounted in the root
// layout), with section tabs. Not public yet: proxy.ts answers 404 for it on harnosandshf.se.
export const metadata: Metadata = {
  title: { default: "Kunskapsbank", template: "%s · Kunskapsbank" },
  description: "Härnösands HF:s kunskapsbank för föräldrar, spelare och tränare: avgifter, rutiner, dokument och svar på vanliga frågor.",
  robots: { index: false, follow: false },
}

export default async function KunskapsbankLayout({ children }: { children: React.ReactNode }) {
  const host = (await headers()).get("host")
  const showEkonomi = await ekonomiVisible(host)
  const guides = await guidesVisible(host)
  return (
    <>
      <Header />
      <main className="flex-1 bg-white">
        <div className="h-24" />
        <KbNav hide={[...(showEkonomi ? [] : ["/kunskapsbank/ekonomi"]), ...(guides.cafe ? [] : ["/kunskapsbank/arbetsuppdrag"])]} />
        {children}
        <div className="h-12" />
      </main>
      <Footer />
    </>
  )
}
