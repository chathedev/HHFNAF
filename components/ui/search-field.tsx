"use client"

import { forwardRef, useEffect, useImperativeHandle, useRef, type InputHTMLAttributes } from "react"
import { Search, X } from "lucide-react"

// One search box for the whole site: a magnifier, the field and ONE clear button.
// The browser's own clear "x" for type="search" is switched off (globals.css), so there is
// never a second, different-looking cross. Escape clears; "/" focuses the box when
// `shortcut` is set (like most sites), unless you are already typing somewhere.

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type"> & {
  value: string
  onValueChange: (value: string) => void
  shortcut?: boolean
  className?: string
  inputClassName?: string
}

export const SearchField = forwardRef<HTMLInputElement, Props>(function SearchField(
  { value, onValueChange, shortcut = false, className = "", inputClassName = "", placeholder, ...rest },
  ref,
) {
  const inputRef = useRef<HTMLInputElement>(null)
  useImperativeHandle(ref, () => inputRef.current as HTMLInputElement)

  useEffect(() => {
    if (!shortcut) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (target && (target.isContentEditable || /^(input|textarea|select)$/i.test(target.tagName))) return
      event.preventDefault()
      inputRef.current?.focus()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [shortcut])

  const clear = () => {
    onValueChange("")
    inputRef.current?.focus()
  }

  return (
    <div data-search-field="" className={`group relative flex items-center border border-slate-200 bg-white transition-colors focus-within:border-slate-900 ${className}`}>
      <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400 transition-colors group-focus-within:text-slate-700" aria-hidden />
      <input
        ref={inputRef}
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        spellCheck={false}
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && value) {
            event.preventDefault()
            onValueChange("")
          }
        }}
        placeholder={placeholder}
        className={`hhf-search w-full bg-transparent py-2.5 pl-9 pr-11 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none ${inputClassName}`}
        {...rest}
      />
      {value ? (
        <button
          type="button"
          onClick={clear}
          aria-label="Rensa sökningen"
          className="absolute right-1.5 inline-flex h-8 w-8 items-center justify-center text-slate-400 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      ) : (
        shortcut && (
          <kbd className="pointer-events-none absolute right-3 hidden border border-slate-200 px-1.5 text-[11px] font-semibold text-slate-400 sm:inline-block" aria-hidden>
            /
          </kbd>
        )
      )}
    </div>
  )
})
