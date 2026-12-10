import { isStagingHost } from "@/lib/bildbank"
import { bildbankImageResponse } from "@/lib/bildbank-server"

export const dynamic = "force-dynamic"

// Thumbnails for the bank's own catalogue, at most 480 px wide. On staging hosts (lyrnet only)
// they cover every approved use, also Tryck or Sociala medier only. Anywhere else, also once the
// knowledge base is public, only Hemsida = ja, exactly like /bildbank/<id>.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return bildbankImageResponse(req, id, { preview: isStagingHost(req.headers.get("host")) })
}
