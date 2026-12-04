"use client"

import { ArrowRight, CalendarDays, MapPin } from "lucide-react"
import { KAMPEN_CARD, type KampenStatus } from "@/lib/kampen"
import { useKampenHref } from "@/lib/use-kampen-href"

// News card for Handbollskampen on the home page. On the public site it renders only while the
// camp's sales are open (status from the server, see lib/kampen.ts) and nothing otherwise, so a
// closed camp leaves no gap. Staging follows the same switch, linked to the staging camp.
export function KampenCard({ status }: { status?: KampenStatus | null }) {
  const href = useKampenHref(status)
  if (!href) return null
  const c = KAMPEN_CARD
  return (
    <a
      href={href}
      className="group relative mb-5 block overflow-hidden rounded-[4px] bg-[#102030] text-white shadow-sm ring-1 ring-black/5 transition hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffcc55]"
      aria-label={`${c.title}, ${c.when} i ${c.where}. Läs mer och anmäl`}
    >
      <img
        src="/kampen/handbollskampen.webp"
        alt=""
        width={900}
        height={600}
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover object-[center_30%] opacity-80 transition duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100 sm:opacity-70"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#102030] via-[#102030]/85 to-[#102030]/5 sm:bg-gradient-to-r sm:via-[#102030]/85 sm:to-[#102030]/30" aria-hidden="true" />
      <div className="relative flex min-h-[220px] flex-col justify-between gap-5 p-5 pt-36 sm:min-h-[240px] sm:p-7">
        <div className="max-w-md">
          <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.3em] text-[#ffcc55]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#ffcc55]" aria-hidden="true" />
            {c.kicker}
          </p>
          <h2 className="mt-2 text-[28px] font-extrabold uppercase leading-[0.95] tracking-tight sm:text-4xl [font-stretch:condensed]">
            {c.title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-white/85">{c.lead}</p>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold text-white">
            <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4 text-[#ffcc55]" aria-hidden="true" />{c.when}</span>
            <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4 text-[#ffcc55]" aria-hidden="true" />{c.where}</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {c.options.map((o) => (
              <span key={o} className="rounded-full border border-white/25 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white/90 backdrop-blur-sm">{o}</span>
            ))}
          </div>
          <span className="inline-flex shrink-0 items-center gap-2 rounded-[5px] bg-[#ffcc55] px-4 py-2.5 text-sm font-bold text-[#131f2f] transition group-hover:bg-white">
            {c.from} · Läs mer <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </div>
      </div>
    </a>
  )
}
