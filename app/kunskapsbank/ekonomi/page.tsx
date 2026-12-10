import type { Metadata } from "next"
import { headers } from "next/headers"
import Link from "@/components/quiet-link"
import { ArrowRight } from "lucide-react"
import { DocLinks, DraftBanner, NoteList, VerifyChip } from "@/components/kunskapsbank/ekonomi"
import { notFound } from "next/navigation"
import { ekonomiPublishable, exampleAmount, getDocs, getEkonomi, getFeesLive, isPreviewHost, KB_EXTERNAL, resolveDoc } from "@/lib/kunskapsbank-data"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Så fungerar ekonomin" }

// "Så fungerar ekonomin i HHF" (Jonas 2026-12-09): for parents and for coaches and team
// treasurers. Texts from content/kunskapsbank/ekonomi.json, amounts from fees.json or the
// approved Ekonomi sheet in Webben (getFeesLive). The team pages show the same data per group.
export default async function EkonomiPage() {
  const [ekonomi, docsIndex, h] = await Promise.all([getEkonomi(), getDocs(), headers()])
  const fees = await getFeesLive(docsIndex.files)
  const preview = isPreviewHost(h.get("host"))
  // Outside the preview the page exists only once ekonomiansvarig has checked every item.
  if (!preview && !ekonomiPublishable(ekonomi)) notFound()
  const docs = ["livscykeln", "styrelsemoten", "resepolicy", "roller-inom-laget"]
    .map((key) => resolveDoc(key, ["foraldrar", "ledare"], docsIndex.files, preview))
    .filter((d): d is NonNullable<typeof d> => Boolean(d))
  return (
    <div className="container px-4 md:px-6">
      <div className="mx-auto max-w-5xl">
        <div className="mx-auto max-w-3xl pb-8 pt-10 text-center md:pt-14">
          <p className="text-xs font-semibold uppercase tracking-[0.45em] text-emerald-600">Kunskapsbank · {ekonomi.season}</p>
          <h1 className="mt-3 text-4xl font-black text-gray-900 md:text-5xl">{ekonomi.title}</h1>
          <p className="mt-4 text-base leading-relaxed text-gray-600 md:text-lg">{ekonomi.lead}</p>
        </div>
        {preview && ekonomi.status && <DraftBanner text={ekonomi.status} />}

        {/* Jump links: parents first, then coaches and treasurers */}
        <nav aria-label="På sidan" className="mx-auto flex max-w-3xl flex-wrap justify-center gap-2">
          {[
            ["#familjen", "Det familjen betalar"],
            ["#foreningen", "Det föreningen bekostar"],
            ["#lagbidrag", "Lagbidraget"],
            ["#lagkassor", "För ledare och lagkassörer"],
            ["#exempel", "Exempel: cup"],
          ].map(([href, label]) => (
            <a key={href} href={href} className="rounded-[3px] border border-gray-300 bg-white px-3 py-1.5 text-sm font-semibold text-gray-700 transition hover:border-emerald-600 hover:text-emerald-700">
              {label}
            </a>
          ))}
        </nav>

        {/* What the family pays */}
        <section id="familjen" className="scroll-mt-36 border-t border-gray-100 py-12 md:py-14">
          <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-emerald-600">För föräldrar</p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">{ekonomi.family.title}</h2>
          <div className="mt-6 grid gap-3 md:grid-cols-3">
            {ekonomi.family.items.map((item) => (
              <article key={item.title} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
                  {item.title}
                  <VerifyChip show={preview && Boolean(item.verify)} />
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-800">{item.title === "Medlemsavgift" ? fees.membership : item.title === "Laglicens" ? fees.license : item.text}</p>
                {item.title === "Medlemsavgift" && <p className="mt-2 text-sm leading-relaxed text-gray-600">{fees.membershipWho}</p>}
                {item.fees && (
                  <Link href="/kunskapsbank/avgifter" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:underline">
                    Avgift per födelseår <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </Link>
                )}
              </article>
            ))}
          </div>
          <div className="mt-6 rounded-2xl border border-gray-200 bg-gray-50/60 p-5">
            <h3 className="text-sm font-bold text-gray-900">{ekonomi.family.extraTitle}</h3>
            <div className="mt-3">
              <NoteList notes={ekonomi.family.extra} preview={preview} />
            </div>
          </div>
          <p className="mt-4 text-sm text-gray-600">{fees.payment}</p>
        </section>

        {/* What the club pays */}
        <section id="foreningen" className="scroll-mt-36 border-t border-gray-100 py-12 md:py-14">
          <h2 className="text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">{ekonomi.club.title}</h2>
          <ul className="mt-5 flex flex-wrap gap-2">
            {ekonomi.club.items.map((x) => (
              <li key={x} className="rounded-[3px] border border-emerald-100 bg-emerald-50/70 px-3 py-1.5 text-sm font-semibold text-emerald-800">
                {x}
              </li>
            ))}
          </ul>
        </section>

        {/* Team grant */}
        <section id="lagbidrag" className="scroll-mt-36 border-t border-gray-100 py-12 md:py-14">
          <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-emerald-600">Lagets egen ekonomi</p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">{ekonomi.grant.title}</h2>
          <p className="mt-3 max-w-3xl leading-relaxed text-gray-700">{ekonomi.grant.intro}</p>
          <dl className="mt-6 grid gap-3 md:grid-cols-2">
            {[
              ["Så räknas det", ekonomi.grant.how],
              ["När det betalas ut", ekonomi.grant.when],
              ["Vad det ska användas till", ekonomi.grant.use],
              ["Inte till", ekonomi.grant.notUse],
            ].map(([dt, dd]) => (
              <div key={dt} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                <dt className="text-xs font-semibold uppercase tracking-wider text-emerald-600">{dt}</dt>
                <dd className="mt-1.5 text-sm leading-relaxed text-gray-800">{dd}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {fees.grant.rows.map((r) => (
              <div key={r.group} className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-white via-white to-emerald-50 p-4 text-center shadow-sm">
                <p className="text-2xl font-black text-emerald-700">{r.amount}</p>
                <p className="mt-1 text-sm font-semibold text-gray-900">{r.group}</p>
                <p className="text-xs text-gray-500">per spelare</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm text-gray-600">
            {ekonomi.grant.extraNote}
            <VerifyChip show={preview && Boolean(ekonomi.grant.extraVerify)} />
          </p>
        </section>

        {/* Coaches and treasurers */}
        <section id="lagkassor" className="scroll-mt-36 border-t border-gray-100 py-12 md:py-14">
          <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-emerald-600">För ledare och lagkassörer</p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">Så sköter ni lagkassan</h2>
          <ol className="mt-6 grid gap-3 md:grid-cols-2">
            {ekonomi.treasurer.steps.map((step, i) => (
              <li key={step.title} className="flex gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-sm font-bold text-white">{i + 1}</span>
                <span>
                  <strong className="block text-gray-900">
                    {step.title}
                    <VerifyChip show={preview && Boolean(step.verify)} />
                  </strong>
                  <span className="mt-1 block text-sm leading-relaxed text-gray-700">{step.text}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        {/* Worked example */}
        <section id="exempel" className="scroll-mt-36 border-t border-gray-100 py-12 md:py-14">
          <h2 className="text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">{ekonomi.example.title}</h2>
          <p className="mt-3 max-w-3xl leading-relaxed text-gray-700">{ekonomi.example.intro}</p>
          <div className="mt-6 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-left text-xs uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Vad</th>
                  <th className="hidden px-4 py-3 font-semibold sm:table-cell">Belopp</th>
                  <th className="px-4 py-3 font-semibold">Vem betalar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {ekonomi.example.rows.map((r) => (
                  <tr key={r.what} className="align-top">
                    <td className="px-4 py-3 text-gray-800">
                      {r.what}
                      <span className="mt-0.5 block text-xs text-gray-500 sm:hidden">{exampleAmount(r.amount, ekonomi, fees)}</span>
                    </td>
                    <td className="hidden px-4 py-3 tabular-nums text-gray-700 sm:table-cell">{exampleAmount(r.amount, ekonomi, fees)}</td>
                    <td className="px-4 py-3 font-semibold text-gray-900">
                      {r.who}
                      <VerifyChip show={preview && Boolean(r.verify)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-gray-600">
            {ekonomi.example.outro}
            <VerifyChip show={preview && Boolean(ekonomi.example.outroVerify)} />
          </p>
        </section>

        {/* Per team and common documents */}
        <section className="border-t border-gray-100 py-12 md:py-14">
          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <h2 className="text-xl font-bold text-gray-900">Vad gäller ditt lag?</h2>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">På varje lagsida står lagets egna avgifter, lagbidrag och villkor först, hämtade från samma underlag som den här sidan.</p>
              <Link href="/lag" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:underline">
                Välj lag <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">Underlag</h2>
              <div className="mt-3">
                <DocLinks docs={docs} />
              </div>
              <ul className="mt-3 space-y-1 text-sm text-gray-600">
                <li>
                  Belopp:{" "}
                  {fees.fromDrive ? (
                    <a href={fees.fromDrive.href} className="font-semibold text-emerald-700 hover:underline">
                      {fees.fromDrive.name}
                    </a>
                  ) : (
                    <a href={fees.source.href} target="_blank" rel="noopener noreferrer" className="font-semibold text-emerald-700 hover:underline">
                      {fees.source.label}
                    </a>
                  )}
                </li>
                {preview && !fees.fromDrive && (
                  <li>
                    <a href="/kunskapsbank/ekonomi/mall.csv" className="font-semibold text-emerald-700 hover:underline">
                      Mall för Ekonomi-arket i Webben
                    </a>{" "}
                    (lägg den i Webben/Avgifter, så styr den beloppen här och på lagsidorna)
                  </li>
                )}
                {KB_EXTERNAL.filter((e) => !/laget\.se/.test(e.href)).map((e) => (
                  <li key={e.href}>
                    <a href={e.href} target="_blank" rel="noopener noreferrer" className="hover:text-emerald-700 hover:underline">
                      {e.title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
