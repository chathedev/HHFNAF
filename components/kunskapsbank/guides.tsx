import { ArrowRight, ArrowUpRight, Coffee, Lock, Square } from "lucide-react"

// Shared pieces for the lathund, the system guide and the café checklist (plain components, no
// hooks or server imports, so the client-side team page can render the café card too).

// Marks a statement that is still to be checked with Matte. Visible, never hidden.
export function MatteChip({ children = "Ska stämmas av med Matte" }: { children?: React.ReactNode }) {
  return (
    <span className="inline-flex rounded-[3px] bg-amber-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-amber-800">{children}</span>
  )
}

// A fact that is missing: shown as a neutral, clearly marked placeholder.
export function Placeholder({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-[3px] border border-dashed border-amber-400 bg-amber-50/70 px-3 py-2 text-sm leading-relaxed text-amber-900">
      <span className="mr-1.5 inline-flex rounded-[3px] bg-amber-200 px-1.5 py-0.5 align-middle text-[10px] font-semibold uppercase tracking-wider">Saknas</span>
      {children}
    </p>
  )
}

export function MatteNote({ children, label }: { children: React.ReactNode; label?: string }) {
  return (
    <p className="flex flex-col gap-1.5 rounded-[3px] border-l-4 border-amber-400 bg-amber-50 px-3 py-2 text-sm leading-relaxed text-amber-900 sm:flex-row sm:items-start sm:gap-2">
      {label ? <MatteChip>{label}</MatteChip> : <MatteChip />}
      <span>{children}</span>
    </p>
  )
}

export function DraftNote({ text }: { text: string }) {
  return (
    <div className="mx-auto mb-8 max-w-3xl rounded-[3px] border-l-4 border-amber-400 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900">
      <strong className="font-semibold">Utkast.</strong> {text.replace(/^Utkast\.\s*/, "")}
    </div>
  )
}

export function Crumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Du är här" className="mb-3 flex flex-wrap items-center justify-center gap-x-2 text-sm text-gray-500">
      {items.map((it, i) => (
        <span key={it.label} className="inline-flex items-center gap-2">
          {it.href ? (
            <a href={it.href} className="inline-flex min-h-[44px] items-center font-semibold text-emerald-700 hover:underline">
              {it.label}
            </a>
          ) : (
            <span className="font-semibold text-gray-700">{it.label}</span>
          )}
          {i < items.length - 1 && <span aria-hidden>›</span>}
        </span>
      ))}
    </nav>
  )
}

// Big, thumb-sized link button.
export function GoButton({ href, children, external = false, tone = "primary" }: { href: string; children: React.ReactNode; external?: boolean; tone?: "primary" | "plain" }) {
  const cls =
    tone === "primary"
      ? "bg-emerald-600 text-white hover:bg-emerald-700"
      : "border border-gray-300 bg-white text-gray-800 hover:border-emerald-600 hover:text-emerald-700"
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[3px] px-4 py-2.5 text-sm font-semibold transition ${cls}`}
    >
      {children}
      {external ? <ArrowUpRight className="h-4 w-4" aria-hidden /> : <ArrowRight className="h-4 w-4" aria-hidden />}
    </a>
  )
}

export function PrivacyNote({ text }: { text: string }) {
  return (
    <p className="mt-6 flex items-start gap-2 rounded-2xl border border-gray-200 bg-gray-50/70 p-4 text-sm leading-relaxed text-gray-700">
      <Lock className="mt-0.5 h-4 w-4 shrink-0 text-gray-500" aria-hidden />
      <span>{text}</span>
    </p>
  )
}

export function CheckItems({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2.5 text-[15px] leading-relaxed text-gray-800">
      {items.map((x) => (
        <li key={x} className="flex gap-2.5">
          <Square className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden />
          <span>{x}</span>
        </li>
      ))}
    </ul>
  )
}

// Team page card: shown for the age groups with café duty. Links to the checklist; assigns nothing.
export function TeamCafeCard({ teamName, preview }: { teamName: string; preview: boolean }) {
  return (
    <section aria-labelledby="lag-cafe" className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm md:p-6">
      <div className="flex items-start gap-4">
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
          <Coffee className="h-5 w-5" aria-hidden />
        </span>
        <div>
          <h2 id="lag-cafe" className="text-lg font-bold text-gray-900">
            Cafépass för {teamName}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-gray-700">
            Enligt föreningens livscykel har den här åldersgruppen cafeansvar. Här finns checklistan för före, under och efter passet. Vilka pass och datum som gäller bestäms av föreningen.
            {preview && <span className="ml-1.5 align-middle"><MatteChip>Ska stämmas av mot årshjulet</MatteChip></span>}
          </p>
        </div>
      </div>
      <div className="mt-4">
        <GoButton href="/kunskapsbank/arbetsuppdrag/cafe">Checklista för cafépass</GoButton>
      </div>
    </section>
  )
}
