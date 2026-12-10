import { docAudiences, docFileUrl, getDoc, isPreviewHost } from "@/lib/kunskapsbank-data"

export const dynamic = "force-dynamic"

// Streams a Drive file (PDF, Word, image) from the kb service, which only serves ids in its index.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^[A-Za-z0-9_-]{10,100}$/.test(id)) return new Response("Hittades inte", { status: 404 })
  // Unapproved documents are served in the preview only.
  if (!isPreviewHost(req.headers.get("host"))) {
    const doc = await getDoc(id)
    if (!doc || docAudiences(doc.file) === null) return new Response("Hittades inte", { status: 404 })
  }
  const upstream = await fetch(docFileUrl(id), { cache: "no-store" }).catch(() => null)
  if (!upstream || !upstream.ok || !upstream.body) return new Response("Hittades inte", { status: 404 })
  const headers = new Headers()
  for (const name of ["content-type", "content-disposition", "content-length"]) {
    const value = upstream.headers.get(name)
    if (value) headers.set(name, value)
  }
  headers.set("cache-control", "no-store")
  headers.set("x-content-type-options", "nosniff")
  headers.set("content-security-policy", "frame-ancestors 'none'; form-action 'none'; base-uri 'none'")
  return new Response(upstream.body, { status: 200, headers })
}
