import { bildbankImageResponse } from "@/lib/bildbank-server"

export const dynamic = "force-dynamic"

// Stable image URLs for the website: /bildbank/<id>[?w=640]. Served only while the image is
// approved with Hemsida = ja; otherwise 410 with a one minute cache, so a withdrawn image
// disappears from every page within about a minute. lib/image-loader.ts keeps these URLs out
// of the Next image optimizer, which would cache them for hours.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return bildbankImageResponse(req, id)
}
