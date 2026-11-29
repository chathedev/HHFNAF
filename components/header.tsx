"use client"

import { useState, useEffect } from "react"
import Link from "@/components/quiet-link"
import { useOmOssVisible } from "@/lib/use-om-oss-visible"
import Image from "@/components/quiet-image"
import { Menu, X, Instagram, Facebook, ShoppingBag } from "lucide-react"
import { usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import { SHOP_URL, useShopStatus } from "@/components/shop-status-provider"

function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const showOmOss = useOmOssVisible()
  const [scrolled, setScrolled] = useState(false)
  const pathname = usePathname()
  const { shopVisible } = useShopStatus()

  useEffect(() => {
    let ticking = false
    const syncScrolled = () => setScrolled(window.scrollY > 50)
    const handleScroll = () => {
      if (ticking) return
      ticking = true
      requestAnimationFrame(() => {
        syncScrolled()
        ticking = false
      })
    }

    // A reload restores the previous scroll position without firing a scroll event, so
    // reading it once on mount is what keeps the header from rendering its transparent
    // top state while the page is actually scrolled down and content passes under it.
    syncScrolled()
    // Browsers restore the offset slightly after hydration, so check again on the next
    // frame and once the page has fully loaded.
    const raf = requestAnimationFrame(syncScrolled)
    window.addEventListener("load", syncScrolled)
    window.addEventListener("scroll", handleScroll, { passive: true })
    window.addEventListener("resize", syncScrolled)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("load", syncScrolled)
      window.removeEventListener("scroll", handleScroll)
      window.removeEventListener("resize", syncScrolled)
    }
  }, [])

  // Mobile menu: close on navigation.
  useEffect(() => {
    setIsMenuOpen(false)
  }, [pathname])

  // While the mobile menu is open, the page behind it is frozen (no background scrolling,
  // also on iOS) and Escape closes the menu. The scroll position is restored on close.
  useEffect(() => {
    if (!isMenuOpen) return
    const scrollY = window.scrollY
    const body = document.body
    const prev = { position: body.style.position, top: body.style.top, width: body.style.width, overflow: body.style.overflow }
    body.style.position = "fixed"
    body.style.top = `-${scrollY}px`
    body.style.width = "100%"
    body.style.overflow = "hidden"
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsMenuOpen(false)
    }
    const onResize = () => {
      if (window.innerWidth >= 768) setIsMenuOpen(false)
    }
    window.addEventListener("keydown", onKey)
    window.addEventListener("resize", onResize)
    return () => {
      body.style.position = prev.position
      body.style.top = prev.top
      body.style.width = prev.width
      body.style.overflow = prev.overflow
      window.scrollTo(0, scrollY)
      window.removeEventListener("keydown", onKey)
      window.removeEventListener("resize", onResize)
    }
  }, [isMenuOpen])

  // The header used to be gated by a hardcoded allow-list, which silently dropped it
  // from any page added later - /tabeller, /partners and /links all render <Header />
  // and got nothing. Only the internal tools opt out now; every public page that mounts
  // the component gets it.
  const CHROMELESS_PREFIXES = ["/admin", "/editor", "/login", "/instructions"]
  if (CHROMELESS_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    return null
  }

  const navLinks = [
    { name: "Hem", href: "/" },
    { name: "Lag", href: "/lag" },
    { name: "Matcher", href: "/matcher" },
    { name: "Tabeller", href: "/tabeller" },
    { name: "Scout", href: "/scout" },
    ...(showOmOss ? [{ name: "Om oss", href: "/om-oss" }] : []),
    { name: "Kontakt", href: "/kontakt" },
  ]
  // /scout has sub pages (teams, match previews); keep its link active on all of them.
  const isActive = (href: string) => pathname === href || (href === "/scout" && pathname.startsWith("/scout/"))

  return (
    <>
      <header
        className={`fixed top-0 left-0 w-full z-50 text-white shadow-lg transition-[background-color] duration-300
          ${
            pathname === "/"
              ? scrolled
                ? "bg-black/95"
                : "bg-transparent"
              : "bg-black/95"
          }
        `}
      >
        <div className="container mx-auto px-4 py-2 flex justify-between items-center">
          <Link href="/" className="flex items-center gap-3">
            <div className="relative w-16 h-16">
              <Image
                src="/logo.png"
                alt="Härnösands HF Logo"
                fill
                className="object-contain"
                priority
                quality={75}
                sizes="56px"
              />
            </div>
            <div>
              <div className="font-bold text-lg">Härnösands HF</div>
            </div>
          </Link>

          <Button
            className="md:hidden p-2"
            size="icon"
            variant="ghost"
            aria-expanded={isMenuOpen}
            aria-label={isMenuOpen ? "Stäng meny" : "Öppna meny"}
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? <X size={28} /> : <Menu size={28} />}
          </Button>

          {/* Desktop navigation */}
          <nav className="hidden md:flex items-center gap-6 ml-auto">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`relative whitespace-nowrap text-base font-medium py-2 group transition-colors duration-300
                  ${isActive(link.href) ? "text-orange-500" : "text-white hover:text-gray-300"}
                `}
              >
                {link.name}
                <span
                  className={`absolute bottom-0 left-0 h-[3px] bg-orange-500 transition-[width] duration-300 ease-out
                    ${isActive(link.href) ? "w-full" : "w-0 group-hover:w-full"}
                  `}
                />
              </Link>
            ))}
            {shopVisible ? (
              <Link
                href={SHOP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-3 rounded-[3px] border border-emerald-300/25 bg-emerald-400 px-4 py-2 text-sm font-semibold text-black shadow-[0_10px_30px_rgba(74,222,128,0.18)] transition hover:bg-emerald-300"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>Butik</span>
                <span className="rounded-sm bg-black/10 px-2 py-0.5 text-[10px] uppercase tracking-[0.2em] text-black/70">
                  Hämta lokalt
                </span>
              </Link>
            ) : (
              <span
                aria-disabled="true"
                className="inline-flex items-center gap-3 rounded-[3px] border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-white/35 cursor-not-allowed"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>Butik</span>
                <span className="rounded-sm bg-white/10 px-2 py-0.5 text-[10px] uppercase tracking-[0.2em] text-white/40">
                  Ej tillgänglig
                </span>
              </span>
            )}
            {/* Social links moved inside this flex container for right alignment */}
            <div className="flex items-center space-x-4">
              <Link href="https://www.instagram.com/harnosandshf/" target="_blank" rel="noopener noreferrer" aria-label="Följ Härnösands HF på Instagram">
                <Instagram className="h-6 w-6 text-gray-400 hover:text-white" />
              </Link>
              <Link href="https://www.facebook.com/harnosandshf/" target="_blank" rel="noopener noreferrer" aria-label="Följ Härnösands HF på Facebook">
                <Facebook className="h-6 w-6 text-gray-400 hover:text-white" />
              </Link>
            </div>
          </nav>
        </div>
      </header>

      <div
        className={`fixed inset-x-0 top-20 bottom-0 z-[46] md:hidden transition-[opacity,transform] duration-300 ease-in-out ${
          isMenuOpen ? "opacity-100 translate-y-0 pointer-events-auto" : "opacity-0 -translate-y-4 pointer-events-none"
        }`}
      >
        <div className="h-full overflow-y-auto overscroll-contain bg-black border-t border-gray-800">
          <div className="container mx-auto px-4 py-6">
            <nav className="flex flex-col gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`relative text-lg font-medium py-3 px-4 rounded-[3px] transition-all duration-200
                    ${
                      isActive(link.href)
                        ? "text-orange-500 bg-orange-500/10"
                        : "text-white hover:text-gray-300 hover:bg-white/5"
                    }
                  `}
                  onClick={() => setIsMenuOpen(false)}
                >
                  {link.name}
                </Link>
              ))}
            </nav>

            {shopVisible ? (
              <Link
                href={SHOP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 flex items-center gap-3 rounded-[3px] border border-emerald-400/20 bg-emerald-400 px-4 py-4 text-black shadow-[0_14px_40px_rgba(74,222,128,0.14)] transition hover:bg-emerald-300"
                onClick={() => setIsMenuOpen(false)}
              >
                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-md bg-black/10">
                  <ShoppingBag className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold uppercase tracking-[0.2em] text-black/70">Supporterbutik</div>
                  <div className="text-base font-bold leading-tight">Beställ online, hämta lokalt</div>
                  <div className="text-sm text-black/70">Ingen leverans</div>
                </div>
              </Link>
            ) : (
              <div
                aria-disabled="true"
                className="mt-4 flex items-center gap-3 rounded-lg border border-white/10 bg-white/5 px-4 py-4 text-white/35 cursor-not-allowed"
              >
                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-md bg-white/10">
                  <ShoppingBag className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold uppercase tracking-[0.2em] text-white/30">Supporterbutik</div>
                  <div className="text-base font-bold leading-tight">Ej tillgänglig just nu</div>
                  <div className="text-sm text-white/30">Försök igen senare</div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-center gap-6 mt-6 pt-6 border-t border-gray-800">
              <Link href="https://www.instagram.com/harnosandshf/" target="_blank" rel="noopener noreferrer" aria-label="Följ Härnösands HF på Instagram">
                <Instagram className="h-6 w-6 text-gray-400 hover:text-white transition-colors" />
              </Link>
              <Link href="https://www.facebook.com/harnosandshf/" target="_blank" rel="noopener noreferrer" aria-label="Följ Härnösands HF på Facebook">
                <Facebook className="h-6 w-6 text-gray-400 hover:text-white transition-colors" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {isMenuOpen && (
        <div
          className="fixed inset-0 bg-black/20 backdrop-blur-sm z-30 md:hidden"
          onClick={() => setIsMenuOpen(false)}
        />
      )}
    </>
  )
}

export { Header }
