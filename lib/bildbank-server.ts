import { promises as fs } from "fs"
import path from "path"
import { bildbankUpstream, demoFile, isBildbankId, isDemoId, isStagingHost } from "@/lib/bildbank"

// Server side of the image routes: /bildbank/<id> (website use, Hemsida = ja only) and
// /kunskapsbank/bildbank/visa/<id> (the bank's catalogue, any approved use, small).
// A withdrawn or unapproved image is a 410 with a one minute cache, so it leaves the site fast.

const SHORT = "public, max-age=60, stale-while-revalidate=0"

const gone = () =>
  new Response("Bilden är inte godkänd för publicering", {
    status: 410,
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": SHORT, "x-robots-tag": "noindex" },
  })

export async function bildbankImageResponse(req: Request, id: string, { preview = false }: { preview?: boolean } = {}): Promise<Response> {
  // Staging examples: the site's own hero photos, never served on any other host.
  if (isDemoId(id)) {
    const demo = isStagingHost(req.headers.get("host")) ? demoFile(id) : null
    if (!demo || (!preview && !demo.web)) return gone()
    const body = await fs.readFile(path.join(process.cwd(), "public", demo.file)).catch(() => null)
    if (!body) return gone()
    return new Response(new Uint8Array(body), { status: 200, headers: { "content-type": "image/webp", "cache-control": SHORT, "x-robots-tag": "noindex" } })
  }
  if (!isBildbankId(id)) return new Response("Hittades inte", { status: 404, headers: { "cache-control": "no-store" } })
  const width = new URL(req.url).searchParams.get("w")
  const upstream = await fetch(bildbankUpstream(id, width, preview), { cache: "no-store", signal: AbortSignal.timeout(30_000) }).catch(() => null)
  if (!upstream) return new Response("Bildbanken svarar inte", { status: 503, headers: { "cache-control": "no-store" } })
  if (upstream.status === 410) {
    await upstream.body?.cancel().catch(() => {})
    return gone()
  }
  if (!upstream.ok || !upstream.body) {
    await upstream.body?.cancel().catch(() => {})
    const status = upstream.status === 404 ? 404 : 503
    return new Response(status === 404 ? "Hittades inte" : "Bildbanken svarar inte", { status, headers: { "cache-control": "no-store" } })
  }
  const headers = new Headers({ "content-type": "image/webp", "cache-control": SHORT, "x-content-type-options": "nosniff", "x-robots-tag": "noindex" })
  const length = upstream.headers.get("content-length")
  if (length) headers.set("content-length", length)
  return new Response(upstream.body, { status: 200, headers })
}
