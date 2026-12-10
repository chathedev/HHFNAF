"use client"

import { useEffect, useRef, useState } from "react"
import { Camera, Images, X } from "lucide-react"
import { DEMO_LABEL, bildbankPath, bildbankSrc, creditLine, fetchBildbankClient, type BildbankImage } from "@/lib/bildbank"

export type BildbankPick = { url: string; alt: string; credit: string; image: BildbankImage }

// "Välj ur bildbanken" for the site editor: lists only images the club has approved for the
// website (Hemsida = ja) and returns the stable /bildbank/<id> URL.
export function BildbankPickerButton({ onPick }: { onPick: (pick: BildbankPick) => void }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-100"
      >
        <Images className="h-4 w-4" aria-hidden />
        Välj ur bildbanken
      </button>
      {open && (
        <BildbankPickerDialog
          onClose={() => setOpen(false)}
          onPick={(pick) => {
            setOpen(false)
            onPick(pick)
          }}
        />
      )}
    </>
  )
}

function BildbankPickerDialog({ onClose, onPick }: { onClose: () => void; onPick: (pick: BildbankPick) => void }) {
  const [state, setState] = useState<{ images: BildbankImage[]; demo: boolean; error: string | null } | null>(null)
  const [failed, setFailed] = useState(false)
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    let live = true
    fetchBildbankClient()
      .then((body) => live && setState({ ...body, images: body.images.filter((img) => img.usage.web) }))
      .catch(() => live && setFailed(true))
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current()
    window.addEventListener("keydown", onKey)
    return () => {
      live = false
      window.removeEventListener("keydown", onKey)
    }
  }, [])

  return (
    <div className="fixed inset-0 z-[9999] flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bildbank-picker-title"
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-gray-100 px-5 py-4">
          <div>
            <h2 id="bildbank-picker-title" className="text-lg font-bold text-gray-900">
              Välj ur bildbanken
            </h2>
            <p className="text-sm text-gray-500">Bara bilder som föreningen har godkänt för hemsidan.</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100" aria-label="Stäng">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto p-5">
          {state?.demo && <p className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-950">{DEMO_LABEL}. Visas bara på staging.</p>}
          {failed ? (
            <p className="text-center text-gray-500">Bildbanken kunde inte hämtas. Försök igen om en stund.</p>
          ) : !state ? (
            <p className="text-center text-gray-500">Hämtar bilder…</p>
          ) : state.images.length === 0 ? (
            <p className="text-center text-gray-500">
              {state.error || "Inga bilder är godkända för hemsidan än."}{" "}
              <a href="/kunskapsbank/bildbank#guide" target="_blank" rel="noopener noreferrer" className="font-semibold text-emerald-700 hover:underline">
                Så lägger du till bilder
              </a>
            </p>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {state.images.map((img) => {
                const credit = creditLine(img)
                return (
                  <li key={img.id}>
                    <button
                      type="button"
                      onClick={() => onPick({ url: bildbankPath(img.id), alt: img.alt || "", credit, image: img })}
                      className="group block w-full overflow-hidden rounded-xl border border-gray-200 text-left hover:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      <span className="relative block aspect-[4/3] bg-gray-100">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={bildbankSrc(img.id, 480)} alt={img.alt || ""} loading="lazy" className="h-full w-full object-cover" />
                        {img.demo && <span className="absolute left-2 top-2 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-950">Exempel</span>}
                      </span>
                      <span className="block px-2.5 py-2 text-xs">
                        <span className="block truncate font-semibold text-gray-900">{img.name}</span>
                        <span className={`mt-0.5 flex items-center gap-1 ${credit ? "text-gray-700" : "text-gray-400"}`}>
                          {credit && <Camera className="h-3 w-3 shrink-0 text-orange-500" aria-hidden />}
                          {credit ? `${credit} (ska anges)` : "Fotograf behöver inte anges"}
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
