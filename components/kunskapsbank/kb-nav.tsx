"use client"

import Link from "@/components/quiet-link"
import { useSitePath } from "@/lib/use-site-path"

const ITEMS = [
  { href: "/kunskapsbank", label: "Start" },
  { href: "/kunskapsbank/foraldrar", label: "Föräldrar" },
  { href: "/kunskapsbank/spelare", label: "Spelare" },
  { href: "/kunskapsbank/ledare", label: "Ledare" },
  { href: "/kunskapsbank/ekonomi", label: "Ekonomi" },
  { href: "/kunskapsbank/avgifter", label: "Avgifter" },
  { href: "/kunskapsbank/arbetsuppdrag", label: "Arbetsuppdrag" },
  { href: "/kunskapsbank/foreningsklader", label: "Föreningskläder" },
  { href: "/kunskapsbank/dokument", label: "Dokument" },
  { href: "/kunskapsbank/bildbank", label: "Bildbank" },
]

// Section tabs under the site header, the same pattern as the Om oss page.
export function KbNav({ hide = [] }: { hide?: string[] }) {
  const pathname = useSitePath()
  const active = (href: string) => (href === "/kunskapsbank" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`))
  return (
    <nav aria-label="Kunskapsbank" className="sticky top-20 z-30 border-y border-gray-100 bg-white/95 backdrop-blur">
      <div className="container px-4 md:px-6">
        <ul className="mx-auto flex max-w-5xl gap-6 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {ITEMS.filter((item) => !hide.includes(item.href)).map((item) => (
            <li key={item.href} className="shrink-0">
              <Link
                href={item.href}
                aria-current={active(item.href) ? "page" : undefined}
                className={`inline-flex border-b-2 py-3 text-sm font-semibold transition-colors ${
                  active(item.href) ? "border-emerald-600 text-emerald-700" : "border-transparent text-gray-500 hover:text-gray-900"
                }`}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  )
}
