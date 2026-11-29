"use client"

import { useEffect, useRef, useState } from "react"

// Section links that stay under the fixed site header and mark the section being read: the
// last section whose top has passed just below the bar (the first one before any has).
export function AboutNav({ sections }: { sections: { id: string; label: string }[] }) {
  const [active, setActive] = useState(sections[0]?.id ?? "")
  const listRef = useRef<HTMLUListElement>(null)

  // On a phone the row scrolls sideways: keep the marked link in view (only sideways).
  useEffect(() => {
    const list = listRef.current
    const link = list?.querySelector<HTMLElement>('[aria-current="true"]')
    if (!list || !link) return
    const target = link.offsetLeft - (list.clientWidth - link.offsetWidth) / 2
    list.scrollTo({ left: Math.max(0, target), behavior: "smooth" })
  }, [active])

  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      let current = sections[0]?.id ?? ""
      for (const s of sections) {
        const node = document.getElementById(s.id)
        if (node && node.getBoundingClientRect().top <= 180) current = s.id
      }
      // At the very bottom the last section counts, even if it is short.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = sections[sections.length - 1]?.id ?? current
      setActive(current)
    }
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update)
    }
    update()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [sections])

  return (
    <nav aria-label="Om oss" className="sticky top-20 z-30 border-y border-gray-100 bg-white/95 backdrop-blur">
      <div className="container px-4 md:px-6">
        <ul ref={listRef} className="relative mx-auto flex max-w-5xl gap-6 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {sections.map((s) => (
            <li key={s.id} className="shrink-0">
              <a
                href={`#${s.id}`}
                aria-current={active === s.id ? "true" : undefined}
                className={`inline-flex border-b-2 py-3 text-sm font-semibold transition-colors ${
                  active === s.id ? "border-emerald-600 text-emerald-700" : "border-transparent text-gray-500 hover:text-gray-900"
                }`}
              >
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  )
}
