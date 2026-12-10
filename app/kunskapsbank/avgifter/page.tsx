import type { Metadata } from "next"
import { getFeesLive } from "@/lib/kunskapsbank-data"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Avgifter" }

export default async function AvgifterPage() {
  const fees = await getFeesLive()
  const cards: [string, string, string?][] = [
    ["Medlemsavgift", fees.membership, fees.membershipWho],
    ["Laglicens", fees.license],
    ["Så betalar ni", fees.payment],
    ["Vad avgiften går till", fees.grant.clubPays],
  ]
  return (
    <div className="container px-4 md:px-6">
      <div className="mx-auto max-w-5xl">
        <div className="mx-auto max-w-3xl pb-10 pt-10 text-center md:pt-14">
          <p className="text-xs font-semibold uppercase tracking-[0.45em] text-emerald-600">Kunskapsbank</p>
          <h1 className="mt-3 text-4xl font-black text-gray-900 md:text-5xl">Avgifter {fees.season}</h1>
          <p className="mt-4 text-base leading-relaxed text-gray-600 md:text-lg">Vad det kostar att vara med, och vad pengarna går till.</p>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <section>
            <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-emerald-600">Per säsong</p>
            <h2 className="mt-2 text-2xl font-bold text-gray-900">Träningsavgift</h2>
            <p className="mt-2 text-gray-600">{fees.trainingWhy}</p>
            <div className="mt-5 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-left text-xs uppercase tracking-wider text-gray-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Ålder</th>
                    <th className="px-4 py-3 text-right font-semibold">Avgift</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {fees.training.map((r) => (
                    <tr key={r.group}>
                      <td className="px-4 py-2.5 text-gray-800">{r.group}</td>
                      <td className="px-4 py-2.5 text-right font-semibold tabular-nums text-gray-900">{r.fee}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-sm text-gray-500">{fees.coaches}</p>
          </section>

          <section className="space-y-3">
            {cards.map(([title, main, extra]) => (
              <article key={title} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-600">{title}</h3>
                <p className="mt-1.5 font-semibold leading-relaxed text-gray-900">{main}</p>
                {extra && <p className="mt-1.5 text-sm leading-relaxed text-gray-600">{extra}</p>}
              </article>
            ))}
          </section>
        </div>

        <section className="mt-14 border-t border-gray-100 pt-12">
          <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-emerald-600">Tillbaka till lagen</p>
          <h2 className="mt-2 text-2xl font-bold text-gray-900">Lagbidrag</h2>
          <p className="mt-2 max-w-3xl text-gray-600">{fees.grant.text}</p>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {fees.grant.rows.map((r) => (
              <div key={r.group} className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-white via-white to-emerald-50 p-4 text-center shadow-sm">
                <p className="text-2xl font-black text-emerald-700">{r.amount}</p>
                <p className="mt-1 text-sm font-semibold text-gray-900">{r.group}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm text-gray-600">{fees.grant.teamPays}</p>
        </section>

        <p className="mt-10 text-sm text-gray-500">
          Källa:{" "}
          {fees.fromDrive ? (
            <a href={fees.fromDrive.href} className="font-semibold text-emerald-700 hover:underline">
              {fees.fromDrive.name}
            </a>
          ) : (
            <a href={fees.source.href} target="_blank" rel="noopener noreferrer" className="font-semibold text-emerald-700 hover:underline">
              {fees.source.label}
            </a>
          )}
          . Hur pengarna används:{" "}
          <a href="/kunskapsbank/ekonomi" className="font-semibold text-emerald-700 hover:underline">
            Så fungerar ekonomin
          </a>
          . Frågor om avgifter: prata med lagets kassör eller mejla{" "}
          <a href="mailto:ekonomi@harnosandshf.se" className="font-semibold text-emerald-700 hover:underline">
            ekonomi@harnosandshf.se
          </a>
          .
        </p>
      </div>
    </div>
  )
}
