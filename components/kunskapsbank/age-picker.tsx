"use client"

import { useState } from "react"
import { ArrowUpRight } from "lucide-react"
import type { KbAge } from "@/lib/kunskapsbank-data"

type Resolved = { label: string; href: string; external: boolean; status?: string; hidden?: boolean }

// One link in the site's style; a temporary test link (preview only) is labelled as such.
export function KbLinkItem({ l }: { l: Resolved }) {
  return (
    <a href={l.href} {...(l.external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:underline">
      {l.label} {l.external && <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />}
      {l.status === "test" && (
        <span className="ml-1 rounded-[3px] bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-800" title="Tillfällig testlänk. Byts mot den godkända versionen i Webben-mappen och visas inte på den publika sidan.">
          Testlänk
        </span>
      )}
    </a>
  )
}

// "Vad gäller för åldersgruppen?": one age group at a time, the site's square buttons.
export function AgePicker({ ages, links }: { ages: (KbAge & { resolved?: Resolved[] })[]; links?: Resolved[] }) {
  const [index, setIndex] = useState(0)
  const age = ages[index]
  if (!age) return null
  return (
    <div>
      <div role="tablist" aria-label="Åldersgrupp" className="flex flex-wrap gap-2">
        {ages.map((a, i) => (
          <button
            key={a.label}
            type="button"
            role="tab"
            aria-selected={i === index}
            onClick={() => setIndex(i)}
            className={`rounded-[3px] border px-3.5 py-2 text-sm font-semibold transition-colors ${
              i === index ? "border-emerald-600 bg-emerald-600 text-white" : "border-gray-300 bg-white text-gray-700 hover:border-emerald-600 hover:text-emerald-700"
            }`}
          >
            {a.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="mt-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm md:p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-emerald-600">{age.label}</p>
        <h3 className="mt-1 text-xl font-bold text-gray-900">{age.title}</h3>
        <div className="mt-3 space-y-3 leading-relaxed text-gray-700">
          {(age.text || []).map((t, i) => (
            <p key={i}>{t}</p>
          ))}
        </div>
        {age.note && <p className="mt-4 text-sm text-gray-500">{age.note}</p>}
        {age.resolved && age.resolved.some((l) => !l.hidden) && (
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
            {age.resolved.filter((l) => !l.hidden).map((l) => (
              <KbLinkItem key={l.href + l.label} l={l} />
            ))}
          </div>
        )}
      </div>
      {links && links.some((l) => !l.hidden) && (
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
          {links.filter((l) => !l.hidden).map((l) => (
            <KbLinkItem key={l.href + l.label} l={l} />
          ))}
        </div>
      )}
    </div>
  )
}
