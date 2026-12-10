"use client"

import { useMemo, useState } from "react"
import { Check, Copy, Camera, ExternalLink } from "lucide-react"
import { USAGE_LABELS, bildbankDriveUrl, bildbankPath, bildbankPreviewSrc, creditLine, type BildbankImage, type BildbankUsageKey } from "@/lib/bildbank"

type Filter = "alla" | BildbankUsageKey

const FILTERS: [Filter, string][] = [
  ["alla", "Alla"],
  ["web", USAGE_LABELS.web],
  ["social", USAGE_LABELS.social],
  ["print", USAGE_LABELS.print],
]

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // Older browsers and non-secure contexts: a hidden textarea.
    const area = document.createElement("textarea")
    area.value = text
    area.setAttribute("readonly", "")
    area.style.position = "fixed"
    area.style.opacity = "0"
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand("copy")
    area.remove()
    return ok
  }
}

// previewAll: thumbnails for every approved use (staging only); otherwise only Hemsida = ja
// images get a picture and the rest a placeholder.
export function BildbankGrid({ images, demo, previewAll }: { images: BildbankImage[]; demo: boolean; previewAll: boolean }) {
  const [filter, setFilter] = useState<Filter>("alla")
  const [copied, setCopied] = useState<string | null>(null)
  const shown = useMemo(() => (filter === "alla" ? images : images.filter((img) => img.usage[filter])), [images, filter])
  const count = (f: Filter) => (f === "alla" ? images.length : images.filter((img) => img.usage[f]).length)

  const copy = async (id: string) => {
    if (await copyText(`${window.location.origin}${bildbankPath(id)}`)) {
      setCopied(id)
      window.setTimeout(() => setCopied((c) => (c === id ? null : c)), 2000)
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtrera på användning">
        {FILTERS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            aria-pressed={filter === key}
            className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
              filter === key ? "border-emerald-600 bg-emerald-600 text-white" : "border-gray-200 bg-white text-gray-700 hover:border-emerald-300 hover:text-emerald-700"
            }`}
          >
            {label} <span className={filter === key ? "text-emerald-100" : "text-gray-400"}>{count(key)}</span>
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-gray-300 bg-white p-6 text-center text-gray-500">Inga bilder får användas så här än.</p>
      ) : (
        <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((img) => {
            const credit = creditLine(img)
            const drive = bildbankDriveUrl(img.id)
            return (
              <li key={img.id} className="flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                <div className="relative aspect-[4/3] bg-gray-100">
                  {previewAll || img.usage.web ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={bildbankPreviewSrc(img.id)} alt={img.alt || ""} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center px-6 text-center text-sm text-gray-500">Inte för hemsidan, visas därför inte här. Öppna bilden i Drive.</span>
                  )}
                  {img.demo && (
                    <span className="absolute left-3 top-3 rounded-full bg-amber-400 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-950 shadow">Exempel</span>
                  )}
                </div>
                <div className="flex flex-1 flex-col gap-3 p-4">
                  <div className="flex flex-wrap gap-1.5">
                    {(Object.keys(USAGE_LABELS) as BildbankUsageKey[]).map((key) =>
                      img.usage[key] ? (
                        <span key={key} className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-200">
                          {USAGE_LABELS[key]}
                        </span>
                      ) : null,
                    )}
                  </div>
                  <div className="min-w-0 text-sm">
                    <p className="truncate font-semibold text-gray-900" title={img.name}>
                      {img.name}
                    </p>
                    {credit ? (
                      <p className="mt-1 flex items-center gap-1.5 text-gray-700">
                        <Camera className="h-3.5 w-3.5 shrink-0 text-orange-500" aria-hidden />
                        <span>
                          {credit} <span className="text-gray-400">(ska anges)</span>
                        </span>
                      </p>
                    ) : (
                      <p className="mt-1 text-gray-400">{img.photographer ? `Foto: ${img.photographer}, behöver inte anges` : "Fotograf behöver inte anges"}</p>
                    )}
                    {img.width && img.height ? <p className="mt-0.5 text-xs text-gray-400">{`${img.width} × ${img.height} px`}</p> : null}
                  </div>
                  {img.usage.web ? (
                    <button
                      type="button"
                      onClick={() => copy(img.id)}
                      className="mt-auto inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-800 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
                    >
                      {copied === img.id ? <Check className="h-4 w-4 text-emerald-600" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
                      {copied === img.id ? "Bildlänken är kopierad" : "Kopiera bildlänk"}
                    </button>
                  ) : drive ? (
                    <a
                      href={drive}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-auto inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-800 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
                    >
                      <ExternalLink className="h-4 w-4" aria-hidden /> Hämta i Drive
                    </a>
                  ) : (
                    <p className="mt-auto rounded-xl bg-gray-50 px-3 py-2 text-center text-xs text-gray-500">Inte för hemsidan. Hämta filen i Drive.</p>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
      {demo && <p className="mt-4 text-center text-xs text-gray-400">Exempelbilderna visas bara på staging och bara så länge bildbanken är tom.</p>}
    </div>
  )
}
