import { getBildbankFor, publicBildbankImage } from "@/lib/bildbank"

export const dynamic = "force-dynamic"

// The images approved for the website (Hemsida = ja), for the site editor's picker. Staging
// hosts get examples while the real bank is empty (marked demo). No approver names or dates
// leave the server.
export async function GET(req: Request) {
  const list = await getBildbankFor(req.headers.get("host"))
  return Response.json(
    { images: list.images.filter((img) => img.usage.web).map(publicBildbankImage), demo: Boolean(list.demo), error: list.stale ? list.error : null },
    { headers: { "cache-control": "no-store", "x-robots-tag": "noindex" } },
  )
}
