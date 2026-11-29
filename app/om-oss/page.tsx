import type { Metadata } from "next"
import { promises as fs } from "fs"
import path from "path"
import Image from "@/components/quiet-image"
import Link from "@/components/quiet-link"
import { ArrowRight, ArrowUpRight, FileText, Mail, MapPin, Phone } from "lucide-react"
import { Header } from "@/components/header"
import Footer from "@/components/footer"
import { getClubTeams } from "@/lib/club-teams"
import { headers } from "next/headers"
import { notFound } from "next/navigation"
import { OM_OSS_PUBLIC, isPublicHost } from "@/lib/om-oss"
import { AboutNav } from "./about-nav"

// Om oss: the club in one page, built like the rest of the site (/lag, /kontakt): one white
// background all the way, a centred page title, sections that follow each other with thin
// dividers. Texts live in public/content/om-oss.json so the club can change them without code;
// the numbers (teams, leaders, training sessions per week) follow laget.se live like /lag.

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Om oss",
  description:
    "Härnösands HF: handboll för alla åldrar i Härnösand. Läs om föreningen, vår historia, styrelsen, värdegrunden, trygghetsarbetet och våra policys.",
  alternates: { canonical: "/om-oss" },
}

type Person = { role: string; name: string; email?: string; phone?: string; url?: string; urlLabel?: string }
type Item = { title: string; text: string; url?: string; status?: string }
type Content = {
  hero: { eyebrow: string; title: string; lead: string; image: string; imageMobile: string; alt: string; credit?: string }
  intro: { title: string; paragraphs: string[]; lagetUrl: string; lagetLabel: string }
  stats: { foundedYear?: number | null; foundedLabel?: string; activeMembers?: string | number | null; activeLabel?: string; kids?: string | null; kidsLabel?: string; note?: string }
  history: { title: string; lead: string; milestones: { year: string; title: string; text: string }[] }
  values: { title: string; lead: string; items: { title: string; text: string }[]; draftNote?: string }
  safety: { title: string; lead: string; items: Item[]; contact?: Person | null; draftNote?: string }
  policies: { title: string; lead: string; items: Item[] }
  board: { title: string; lead: string; members: Person[]; note?: string }
  contact: {
    title: string
    postalAddress: string[]
    visitingAddress?: string[]
    orgNr?: string
    swish?: string
    bankgiro?: string
    emails: { label: string; email: string }[]
    phone?: string
    instagram?: string
    facebook?: string
  }
}

async function getContent(): Promise<Content> {
  const raw = await fs.readFile(path.join(process.cwd(), "public", "content", "om-oss.json"), "utf-8")
  return JSON.parse(raw) as Content
}

const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`

// The site's buttons: square-ish corners, orange for the main action, outlined for the rest.
const BTN = "inline-flex items-center justify-center gap-2 rounded-[3px] px-5 py-2.5 text-sm font-semibold transition-colors"
const BTN_PRIMARY = `${BTN} bg-orange-500 text-white hover:bg-orange-600`
const BTN_OUTLINE = `${BTN} border border-gray-300 bg-white text-gray-900 hover:border-emerald-600 hover:text-emerald-700`

// Text the board has not approved yet carries this note; remove draftNote in the JSON to drop it.
function DraftNote({ text }: { text?: string }) {
  if (!text) return null
  return <p className="mt-3 inline-flex rounded-[3px] bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">{text}</p>
}

// Section heading in the site's own pattern (small green label, bold title, grey lead).
function SectionHead({ id, label, title, lead, children }: { id: string; label: string; title: string; lead?: string; children?: React.ReactNode }) {
  return (
    <div className="max-w-3xl">
      <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-emerald-600">{label}</p>
      <h2 id={`${id}-rubrik`} className="mt-2 text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">
        {title}
      </h2>
      {lead && <p className="mt-3 text-base leading-relaxed text-gray-600">{lead}</p>}
      {children}
    </div>
  )
}

// One section of the page: same white background, a thin line above, the same spacing.
function Section({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-rubrik`} className="scroll-mt-40 border-t border-gray-100 py-14 md:py-20">
      {children}
    </section>
  )
}

export default async function OmOssPage() {
  // Not public yet: 404 on harnosandshf.se, visible on staging and the staging share link.
  if (!OM_OSS_PUBLIC) {
    const h = await headers()
    if (isPublicHost(h.get("x-forwarded-host") || h.get("host"))) notFound()
  }
  const [content, teams] = await Promise.all([getContent(), getClubTeams().catch(() => [])])
  const leaderNames = new Set(teams.flatMap((t) => (t.leaders || []).map((l) => l.name.trim().toLowerCase())))
  const weeklySessions = teams.reduce((sum, t) => sum + (t.trainingPattern || []).length, 0)
  const { hero, intro, stats, history, values, safety, policies, board, contact } = content

  const figures = [
    stats.activeMembers ? { value: `${stats.activeMembers}`, label: stats.activeLabel || "aktiva medlemmar" } : null,
    stats.kids ? { value: `${stats.kids}`, label: stats.kidsLabel || "barn i handbollsfritids" } : null,
    teams.length ? { value: `${teams.length}`, label: "lag och grupper" } : null,
    leaderNames.size ? { value: `${leaderNames.size}`, label: "ideella ledare" } : null,
    weeklySessions ? { value: `${weeklySessions}`, label: "träningar i veckan" } : null,
  ].filter(Boolean) as { value: string; label: string }[]

  const sections = [
    { id: "klubben", label: "Klubben" },
    history.milestones.length ? { id: "historia", label: "Historia" } : null,
    { id: "vardegrund", label: "Värdegrund" },
    { id: "trygghet", label: "Trygghet" },
    { id: "policys", label: "Policys" },
    { id: "styrelse", label: "Styrelse" },
    { id: "kontakt", label: "Kontakt" },
  ].filter(Boolean) as { id: string; label: string }[]

  return (
    <>
      <Header />
      <main className="flex-1 bg-white">
        <div className="h-24" />

        {/* Page title, the same as /lag and /kontakt. */}
        <div className="container px-4 pb-10 pt-8 md:px-6 md:pt-12">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.45em] text-emerald-600">Härnösands HF</p>
            <h1 className="mt-3 text-4xl font-black text-gray-900 md:text-5xl">Om oss</h1>
            <p className="mt-4 text-base leading-relaxed text-gray-600 md:text-lg">{hero.lead}</p>
          </div>

          {figures.length > 0 && (
            <dl className={`mx-auto mt-10 grid max-w-5xl grid-cols-2 gap-3 ${figures.length >= 5 ? "md:grid-cols-5" : figures.length === 4 ? "md:grid-cols-4" : "md:grid-cols-3"}`}>
              {figures.map((f, i) => (
                <div key={f.label} className={`${figures.length % 2 === 1 && i === figures.length - 1 ? "col-span-2 md:col-span-1 " : ""}flex flex-col-reverse items-center rounded-2xl border border-emerald-100 bg-gradient-to-br from-white via-white to-emerald-50 px-3 py-5 text-center shadow-sm`}>
                  <dt className="mt-1 text-sm font-semibold text-gray-900">{f.label}</dt>
                  <dd className="text-3xl font-black text-emerald-700 md:text-4xl">{f.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {stats.note && <p className="mx-auto mt-4 max-w-3xl text-center text-xs text-gray-500">{stats.note}</p>}
        </div>

        <AboutNav sections={sections} />

        <div className="container px-4 md:px-6">
          <div className="mx-auto max-w-5xl">
            {/* Klubben */}
            <Section id="klubben">
              <div className="grid gap-10 lg:grid-cols-[1fr_0.85fr] lg:items-start">
                <div>
                  <SectionHead id="klubben" label="Föreningen" title={intro.title} />
                  <div className="mt-5 space-y-4 leading-relaxed text-gray-700">
                    {intro.paragraphs.map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                  </div>
                  <div className="mt-7 flex flex-wrap gap-3">
                    <Link href="/lag" className={BTN_PRIMARY}>
                      Hitta ditt lag <ArrowRight className="h-4 w-4" aria-hidden />
                    </Link>
                    <a href={intro.lagetUrl} target="_blank" rel="noopener noreferrer" className={BTN_OUTLINE}>
                      {intro.lagetLabel} <ArrowUpRight className="h-4 w-4" aria-hidden />
                    </a>
                  </div>
                </div>
                <figure className="overflow-hidden rounded-2xl border border-gray-200 bg-gray-100">
                  <Image src={hero.image} alt={hero.alt} width={1200} height={800} className="aspect-[4/3] w-full object-cover" />
                  {hero.credit && <figcaption className="border-t border-gray-200 bg-white px-4 py-2 text-xs text-gray-500">Foto: {hero.credit}</figcaption>}
                </figure>
              </div>
            </Section>

            {/* Historia */}
            {history.milestones.length > 0 && (
              <Section id="historia">
                <SectionHead id="historia" label="Historia" title={history.title} lead={history.lead} />
                <ol className="mt-10 grid gap-x-10 md:grid-cols-2">
                  {history.milestones.map((m) => (
                    <li key={`${m.year}-${m.title}`} className="border-l-2 border-emerald-200 py-4 pl-5">
                      <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-500">{m.year}</p>
                      <h3 className="mt-1 font-bold text-gray-900">{m.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-gray-600">{m.text}</p>
                    </li>
                  ))}
                </ol>
              </Section>
            )}

            {/* Värdegrund */}
            <Section id="vardegrund">
              <SectionHead id="vardegrund" label="Värdegrund" title={values.title} lead={values.lead}>
                <DraftNote text={values.draftNote} />
              </SectionHead>
              <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {values.items.map((v) => (
                  <div key={v.title} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                    <h3 className="text-lg font-bold text-emerald-700">{v.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-gray-600">{v.text}</p>
                  </div>
                ))}
              </div>
            </Section>

            {/* Trygghet */}
            <Section id="trygghet">
              <SectionHead id="trygghet" label="Trygghetsarbete" title={safety.title} lead={safety.lead}>
                <DraftNote text={safety.draftNote} />
              </SectionHead>
              <ul className="mt-10 grid gap-3 md:grid-cols-2">
                {safety.items.map((item) => (
                  <li key={item.title} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                    <h3 className="font-bold text-gray-900">{item.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-gray-600">{item.text}</p>
                    {item.url && (
                      <a href={item.url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:underline">
                        Läs mer <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
                      </a>
                    )}
                  </li>
                ))}
              </ul>
              {safety.contact && (
                <div className="mt-4 flex flex-col gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="font-bold text-gray-900">{safety.contact.role}</p>
                    <p className="mt-1 text-sm text-gray-700">{safety.contact.name}</p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {safety.contact.email && (
                      <a href={`mailto:${safety.contact.email}`} className={BTN_PRIMARY}>
                        <Mail className="h-4 w-4" aria-hidden /> {safety.contact.email}
                      </a>
                    )}
                    {safety.contact.url && (
                      <a href={safety.contact.url} target="_blank" rel="noopener noreferrer" className={BTN_OUTLINE}>
                        {safety.contact.urlLabel || "Läs mer"} <ArrowUpRight className="h-4 w-4" aria-hidden />
                      </a>
                    )}
                  </div>
                </div>
              )}
            </Section>

            {/* Policys */}
            <Section id="policys">
              <SectionHead id="policys" label="Policys och riktlinjer" title={policies.title} lead={policies.lead} />
              <ul className="mt-10 divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                {policies.items.map((p) => (
                  <li key={p.title}>
                    {p.url ? (
                      <a
                        href={p.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${p.title} (PDF, öppnas i ny flik)`}
                        className="group flex items-start gap-4 px-5 py-4 transition-colors hover:bg-gray-50"
                      >
                        <FileText className="mt-0.5 h-5 w-5 shrink-0 text-orange-500" aria-hidden />
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold text-gray-900 group-hover:text-emerald-700">{p.title}</span>
                          <span className="mt-0.5 block text-sm text-gray-600">{p.text}</span>
                        </span>
                        <span className="shrink-0 self-center text-xs font-semibold uppercase tracking-wider text-gray-400 group-hover:text-emerald-700">PDF</span>
                      </a>
                    ) : (
                      <div className="flex items-start gap-4 px-5 py-4">
                        <FileText className="mt-0.5 h-5 w-5 shrink-0 text-gray-300" aria-hidden />
                        <span>
                          <span className="block font-semibold text-gray-900">{p.title}</span>
                          <span className="mt-0.5 block text-sm text-gray-600">{p.text}</span>
                        </span>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </Section>

            {/* Styrelse */}
            <Section id="styrelse">
              <SectionHead id="styrelse" label="Styrelse" title={board.title} lead={board.lead} />
              <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {board.members.map((m) => (
                  <li key={`${m.role}-${m.name}`} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">{m.role}</p>
                    <p className="mt-1 text-lg font-bold text-gray-900">{m.name}</p>
                    {m.phone && (
                      <a href={telHref(m.phone)} className="mt-2 inline-flex items-center gap-2 text-sm text-gray-700 hover:text-emerald-700">
                        <Phone className="h-4 w-4 text-gray-400" aria-hidden /> {m.phone}
                      </a>
                    )}
                    {m.email && (
                      <a href={`mailto:${m.email}`} className="mt-1 flex items-center gap-2 break-all text-sm text-gray-700 hover:text-emerald-700">
                        <Mail className="h-4 w-4 shrink-0 text-gray-400" aria-hidden /> {m.email}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
              {board.note && <p className="mt-5 text-sm text-gray-500">{board.note}</p>}
            </Section>

            {/* Kontakt */}
            <Section id="kontakt">
              <SectionHead id="kontakt" label="Kontakt" title={contact.title} />
              <div className="mt-10 grid gap-3 md:grid-cols-3">
                <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                    <MapPin className="h-4 w-4" aria-hidden />
                  </span>
                  <h3 className="mt-3 font-bold text-gray-900">Postadress</h3>
                  <address className="mt-1 text-sm not-italic leading-relaxed text-gray-700">
                    {contact.postalAddress.map((line) => (
                      <span key={line} className="block">
                        {line}
                      </span>
                    ))}
                  </address>
                </div>
                <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                    <Mail className="h-4 w-4" aria-hidden />
                  </span>
                  <h3 className="mt-3 font-bold text-gray-900">E-post</h3>
                  <ul className="mt-1 space-y-2 text-sm">
                    {contact.emails.map((e) => (
                      <li key={e.email}>
                        <span className="block text-gray-500">{e.label}</span>
                        <a href={`mailto:${e.email}`} className="font-semibold text-emerald-700 hover:underline">
                          {e.email}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                    <FileText className="h-4 w-4" aria-hidden />
                  </span>
                  <h3 className="mt-3 font-bold text-gray-900">Föreningsuppgifter</h3>
                  <dl className="mt-1 space-y-1 text-sm">
                    {[
                      ["Org.nr", contact.orgNr],
                      ["Swish", contact.swish],
                      ["Bankgiro", contact.bankgiro],
                    ]
                      .filter(([, v]) => v)
                      .map(([k, v]) => (
                        <div key={k} className="flex justify-between gap-4">
                          <dt className="text-gray-500">{k}</dt>
                          <dd className="font-semibold tabular-nums text-gray-900">{v}</dd>
                        </div>
                      ))}
                  </dl>
                </div>
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/kontakt" className={BTN_PRIMARY}>
                  Skriv till oss <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
                {contact.instagram && (
                  <a href={contact.instagram} target="_blank" rel="noopener noreferrer" className={BTN_OUTLINE}>
                    Instagram
                  </a>
                )}
                {contact.facebook && (
                  <a href={contact.facebook} target="_blank" rel="noopener noreferrer" className={BTN_OUTLINE}>
                    Facebook
                  </a>
                )}
              </div>
            </Section>
          </div>
        </div>
        <div className="h-10" />
      </main>
      <Footer />
    </>
  )
}
