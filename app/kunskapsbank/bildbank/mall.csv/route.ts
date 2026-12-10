import { templateCsv } from "@/lib/bildbank"

export const dynamic = "force-static"

// The Bildbank sheet template: the header row and one example row. Import it in Google Sheets
// (Arkiv, Importera) and name the sheet "Bildbank".
export function GET() {
  return new Response(templateCsv(), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="bildbank-mall.csv"',
      "cache-control": "public, max-age=300",
    },
  })
}
