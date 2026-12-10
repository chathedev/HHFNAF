import { ArrowRight, ArrowUpRight, CheckCircle2, FileText } from "lucide-react"
import type { KbNote, KbResolvedDoc, TeamEconomy } from "@/lib/kunskapsbank-data"

// Shared pieces for the economy page and the team pages. Plain components (no hooks, no server
// imports) so the client-side team page can render them too.

// Marks a statement that is still to be checked with the club's treasurer. Shown in the preview
// only; on the public site the page is published once everything has been checked.
export function VerifyChip({ show }: { show: boolean }) {
  if (!show) return null
  return (
    <span className="ml-1.5 inline-flex rounded-[3px] bg-amber-100 px-1.5 py-0.5 align-middle text-[10px] font-semibold uppercase tracking-wider text-amber-800" title="Stäms av med ekonomiansvarig före publicering">
      Stäms av
    </span>
  )
}

export function DraftBanner({ text }: { text: string }) {
  return (
    <div className="mx-auto mb-8 max-w-3xl rounded-[3px] border-l-4 border-amber-400 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900">
      <strong className="font-semibold">Utkast.</strong> {text.replace(/^Utkast\.\s*/, "")}
    </div>
  )
}

export function NoteList({ notes, preview }: { notes: KbNote[]; preview: boolean }) {
  if (!notes.length) return null
  return (
    <ul className="space-y-2 text-sm leading-relaxed text-gray-700">
      {notes.map((n) => (
        <li key={n.text} className="flex gap-2">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden />
          <span>
            {n.text}
            {n.href && (
              <>
                {" "}
                <a href={n.href} className="font-semibold text-emerald-700 hover:underline">
                  {n.label || "Läs mer"}
                </a>
              </>
            )}
            {n.verify && <VerifyChip show={preview} />}
          </span>
        </li>
      ))}
    </ul>
  )
}

export function DocLinks({ docs }: { docs: KbResolvedDoc[] }) {
  if (!docs.length) return null
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2">
      {docs.map((d) => {
        const external = /^https?:\/\//i.test(d.href)
        return (
          <li key={d.key}>
            <a href={d.href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:underline">
              {external ? null : <FileText className="h-3.5 w-3.5" aria-hidden />}
              {d.title}
              {external && <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />}
              {d.status === "test" && (
                <span className="ml-1 rounded-[3px] bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-800" title="Tillfällig testlänk. Byts mot den godkända versionen i Webben-mappen och visas inte på den publika sidan.">
                  Testlänk
                </span>
              )}
            </a>
          </li>
        )
      })}
    </ul>
  )
}

// "Det här gäller U14": the team's own amounts and terms first, then the common documents.
export function TeamEconomyCard({
  economy,
  teamName,
  docs,
  external,
  preview,
}: {
  economy: TeamEconomy
  teamName: string
  docs: KbResolvedDoc[]
  external: { title: string; href: string }[]
  preview: boolean
}) {
  // The team's own name in the heading ("P14", "F12"); the fee group says where it sits.
  const groupLabel = teamName
  return (
    <section aria-labelledby="lag-ekonomi" className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-white via-white to-emerald-50/60 p-5 shadow-sm md:p-7">
      <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-emerald-600">Säsongen {economy.season}</p>
      <h2 id="lag-ekonomi" className="mt-2 text-2xl font-bold tracking-tight text-gray-900">
        Det här gäller {groupLabel}
      </h2>
      {economy.grants.length > 0 && <p className="mt-1 text-sm text-gray-600">Lagbidragsgrupp {economy.grants.map((g) => g.group).join(" och ")} i föreningens avgiftsmodell.</p>}

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-600">Träningsavgift</h3>
          {economy.training.length ? (
            <ul className="mt-1.5 space-y-0.5">
              {economy.training.map((r) => (
                <li key={r.group} className="flex justify-between gap-3 text-sm">
                  <span className="text-gray-600">{r.group}</span>
                  <span className="font-semibold tabular-nums text-gray-900">{r.fee}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1.5 text-sm text-gray-600">Se avgiftstabellen.</p>
          )}
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-600">Medlemsavgift</h3>
          <p className="mt-1.5 text-sm font-semibold text-gray-900">{economy.membership}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-600">Lagbidrag till laget</h3>
          {economy.grants.length === 1 ? (
            <p className="mt-1.5 text-sm text-gray-700">
              <span className="text-lg font-black text-emerald-700">{economy.grants[0].amount}</span> per spelare och säsong, i två utbetalningar.
              <VerifyChip show={preview && Boolean(economy.grants[0].verify)} />
            </p>
          ) : economy.grants.length > 1 ? (
            <ul className="mt-1.5 space-y-0.5 text-sm">
              {economy.grants.map((g) => (
                <li key={g.group} className="flex justify-between gap-3">
                  <span className="text-gray-600">Födda {g.years.join(", ")}</span>
                  <span className="font-semibold tabular-nums text-gray-900">
                    {g.amount} per spelare
                    <VerifyChip show={preview && Boolean(g.verify)} />
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1.5 text-sm text-gray-600">Lagbidraget betalas ut till ungdomslagen.</p>
          )}
        </div>
      </div>

      <div className="mt-5">
        <h3 className="text-sm font-bold text-gray-900">Villkor för {groupLabel}</h3>
        <div className="mt-2">
          <NoteList
            preview={preview}
            notes={[
              ...economy.licenseNotes,
              ...(economy.grants.length ? [{ text: "Lagbidraget ska bekosta resor, anmälningsavgifter och domare." }] : []),
              { text: `Föreningen bekostar ${economy.clubPays.join(", ").toLowerCase()}.` },
              ...economy.notes,
            ]}
          />
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <a href="/kunskapsbank/ekonomi" className="inline-flex items-center gap-1.5 rounded-[3px] bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700">
          Hela ekonomidokumentet <ArrowRight className="h-4 w-4" aria-hidden />
        </a>
        <a href="/kunskapsbank/foreningsklader" className="inline-flex items-center gap-1.5 rounded-[3px] border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-800 transition hover:border-emerald-600 hover:text-emerald-700">
          Föreningskläder
        </a>
      </div>

      {(docs.length > 0 || external.length > 0) && (
        <div className="mt-6 border-t border-emerald-100 pt-5">
          <h3 className="text-sm font-bold text-gray-900">Gemensamt för hela föreningen</h3>
          <div className="mt-2">
            <DocLinks docs={docs} />
          </div>
          {external.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
              {external.map((e) => (
                <li key={e.href}>
                  <a href={e.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-emerald-700 hover:underline">
                    {e.title} <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {economy.fromDrive && <p className="mt-4 text-xs text-gray-500">Beloppen hämtas från {economy.fromDrive.name} i föreningens Webben-mapp.</p>}
    </section>
  )
}
