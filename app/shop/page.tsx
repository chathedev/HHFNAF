"use client"

import Link from "@/components/quiet-link"
import { ArrowRight, Shirt, ShoppingBag, ShieldAlert } from "lucide-react"
import { Header } from "@/components/header"
import Footer from "@/components/footer"
import { SHOP_URL, useShopStatus } from "@/components/shop-status-provider"
import { useKbHref } from "@/lib/use-kb-href"

// The club's Intersport team shop: kit for players, coaches and parents (Jonas 2026-12-09).
// It is a different shop for a different audience, so it gets its own clear way in here.
const TEAM_SHOP = "https://team.intersport.se/harnosands-handbollsforening"

export default function ShopPage() {
  const { loading, shopVisible, maintenanceMessage } = useShopStatus()
  const kbHref = useKbHref()
  const clubKitHref = kbHref && kbHref.startsWith("/") ? "/kunskapsbank/foreningsklader" : TEAM_SHOP

  return (
    <>
      <Header />
      <main className="min-h-screen bg-white">
        <div className="h-20" />

        {/* Hero */}
        <section className="bg-slate-950 text-white">
          <div className="mx-auto max-w-3xl px-5 py-16 sm:py-20 text-center">
            <p className="text-[11px] font-bold uppercase tracking-wider text-white/40">Supporterbutik</p>
            <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">HHF Butiken</h1>
            <p className="mt-4 text-base text-white/60 max-w-lg mx-auto">
              Matchtröjor, supporterplagg och presenter. Beställ online, hämta lokalt. Betala snabbt med Swish.
            </p>

            {shopVisible && (
              <div className="mt-8 flex flex-col items-center gap-3">
                <Link
                  href={SHOP_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-3 bg-white px-8 py-4 text-base font-bold text-slate-900 transition hover:bg-white/90"
                >
                  <ShoppingBag className="h-5 w-5" />
                  Öppna Butiken
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <div className="flex items-center gap-4 text-sm text-white/40">
                  <span className="flex items-center gap-1.5">
                    <SwishMark className="h-4 w-auto text-emerald-400" />
                    Swish
                  </span>
                  <span>Endast upphämtning</span>
                </div>
              </div>
            )}

            {!shopVisible && (
              <div className="mt-8 mx-auto max-w-md border border-white/10 px-6 py-5 text-left">
                <div className="flex items-start gap-3">
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                  <div>
                    <p className="text-sm font-bold text-white">
                      {loading ? "Kontrollerar status…" : "Butiken är stängd"}
                    </p>
                    <p className="mt-1 text-sm text-white/50">
                      {loading
                        ? "Hämtar aktuell status."
                        : maintenanceMessage || "Tillfälligt stängd för underhåll. Försök igen om en stund."}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Not the place for team kit: that is the club shop at Intersport */}
        <section className="mx-auto max-w-3xl px-5 pt-12">
          <Link
            href={clubKitHref}
            {...(clubKitHref.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className="group flex items-center gap-4 border border-emerald-200 bg-emerald-50/60 p-5 transition hover:border-emerald-400"
          >
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center bg-emerald-600 text-white">
              <Shirt className="h-5 w-5" aria-hidden />
            </span>
            <span className="flex-1">
              <span className="block text-base font-bold text-slate-900">Ska du beställa kläder till laget?</span>
              <span className="mt-0.5 block text-sm text-slate-600">Föreningskläder för spelare och ledare finns i föreningsshopen hos Intersport. Här finns supporterprodukter.</span>
            </span>
            <ArrowRight className="h-5 w-5 shrink-0 text-emerald-700 transition group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </section>

        {/* Features */}
        <section className="mx-auto max-w-3xl px-5 py-16">
          <div className="grid gap-px bg-slate-200 sm:grid-cols-3">
            {[
              { title: "Supporterplagg", text: "Hoodies, t-shirts och accessoarer som gör HHF synligt utanför hallen." },
              { title: "Endast upphämtning", text: "Beställ online och hämta lokalt. Ingen leverans, enkelt och tydligt." },
              { title: "Stöd föreningen", text: "Varje köp hjälper HHF bygga starkare verksamhet runt lagen." },
            ].map((item) => (
              <div key={item.title} className="bg-white p-6">
                <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                <p className="mt-1 text-sm text-slate-500">{item.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Payment strip */}
        <section className="border-t border-slate-100 bg-slate-50">
          <div className="mx-auto max-w-3xl px-5 py-10 text-center">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Betalning</p>
            <div className="mt-4 flex items-center justify-center gap-6">
              <div className="flex items-center gap-2">
                <SwishMark className="h-5 w-auto text-emerald-600" />
                <span className="text-sm font-bold text-slate-900">Swish</span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 bg-emerald-50 px-1.5 py-0.5">Snabbt & säkert</span>
              </div>
            </div>

            {shopVisible && (
              <Link
                href={SHOP_URL}
                target="_blank"
                rel="noreferrer"
                className="mt-6 inline-flex items-center gap-2 bg-slate-900 px-6 py-3 text-sm font-bold text-white transition hover:bg-slate-800"
              >
                Handla nu
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}

function SwishMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 20" fill="none" xmlns="http://www.w3.org/2000/svg">
      <text x="0" y="16" fontFamily="system-ui, -apple-system, sans-serif" fontSize="15" fontWeight="800" fill="currentColor" letterSpacing="-0.3">
        Swish
      </text>
    </svg>
  )
}
