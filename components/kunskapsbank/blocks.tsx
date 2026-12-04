import { ArrowUpRight, CheckCircle2, FileText } from "lucide-react"
import { AgePicker } from "@/components/kunskapsbank/age-picker"
import { resolveLink, type KbBlock, type KbDoc, type KbLink } from "@/lib/kunskapsbank-data"

export function KbLinks({ links, docs }: { links?: KbLink[]; docs: KbDoc[] }) {
  if (!links || !links.length) return null
  return (
    <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
      {links.map((l) => {
        const r = resolveLink(l.href, docs)
        return (
          <a key={l.href + l.label} href={r.href} {...(r.external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:underline">
            {r.external ? null : <FileText className="h-3.5 w-3.5" aria-hidden />}
            {l.label}
            {r.external && <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />}
          </a>
        )
      })}
    </div>
  )
}

export function SectionHead({ eyebrow, title, lead }: { eyebrow?: string; title?: string; lead?: string }) {
  return (
    <div className="max-w-3xl">
      {eyebrow && <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-emerald-600">{eyebrow}</p>}
      {title && <h2 className="mt-2 text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">{title}</h2>}
      {lead && <p className="mt-3 leading-relaxed text-gray-600">{lead}</p>}
    </div>
  )
}

// Renders the handbook blocks (content/kunskapsbank/handbook.json) in the site's style.
export function KbBlocks({ blocks, docs }: { blocks: KbBlock[]; docs: KbDoc[] }) {
  return (
    <>
      {blocks.map((b, i) => {
        if (b.type === "ages" && b.ages && b.ages.length) {
          const ages = b.ages.map((a) => ({ ...a, resolved: (a.links || []).map((l) => ({ label: l.label, ...resolveLink(l.href, docs) })) }))
          const links = (b.links || []).map((l) => ({ label: l.label, ...resolveLink(l.href, docs) }))
          return (
            <section key={i} className="border-t border-gray-100 py-12 md:py-16">
              <SectionHead eyebrow={b.eyebrow} title={b.title} lead={b.sub} />
              <div className="mt-8">
                <AgePicker ages={ages} links={links} />
              </div>
            </section>
          )
        }
        if (b.type === "topics") {
          return (
            <section key={i} className="border-t border-gray-100 py-12 md:py-16">
              <SectionHead eyebrow={b.eyebrow || "Rutiner och ansvar"} title={b.title || "Det här behöver du veta"} />
              <div className="mt-8 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {(b.topics || []).map((t) => (
                  <article key={t.title} className="flex flex-col rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                    <h3 className="text-lg font-bold text-gray-900">{t.title}</h3>
                    {t.items && t.items.length > 0 && (
                      <ul className="mt-3 space-y-2 text-sm leading-relaxed text-gray-700">
                        {t.items.map((x) => (
                          <li key={x} className="flex gap-2">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden />
                            <span>{x}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {(t.text || []).map((x) => (
                      <p key={x} className="mt-3 text-sm leading-relaxed text-gray-600">
                        {x}
                      </p>
                    ))}
                    <div className="mt-auto">
                      <KbLinks links={t.links} docs={docs} />
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )
        }
        return (
          <section key={i} className="py-10 md:py-12">
            <SectionHead eyebrow={b.eyebrow} title={b.title} />
            <div className="mt-4 max-w-3xl space-y-3 leading-relaxed text-gray-700">
              {(b.paragraphs || []).map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
            {b.callout && <p className="mt-5 max-w-3xl rounded-[3px] border-l-4 border-emerald-500 bg-emerald-50/70 px-4 py-3 text-sm leading-relaxed text-gray-800">{b.callout}</p>}
            {b.bullets && b.bullets.length > 0 && (
              <ul className="mt-4 max-w-3xl list-disc space-y-1 pl-5 text-gray-700">
                {b.bullets.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            )}
            <KbLinks links={b.links} docs={docs} />
          </section>
        )
      })}
    </>
  )
}
