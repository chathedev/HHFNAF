import { getFeesLive } from "@/lib/kunskapsbank-data"

export const dynamic = "force-dynamic"

// Template for the "Ekonomi" Google Sheet in Webben/Avgifter, filled with today's amounts.
// Import it in Google Sheets (Arkiv, Importera). Once the sheet is in Webben its rows decide the
// amounts on /kunskapsbank/ekonomi, /kunskapsbank/avgifter and every team page.
export async function GET() {
  // Today's amounts, including an approved sheet already in Webben, so re-importing keeps them.
  const fees = await getFeesLive()
  const cell = (value: string) => `"${String(value).replace(/"/g, '""')}"`
  const rows: string[][] = [["Typ", "Grupp", "Belopp", "Text"]]
  for (const r of fees.training) rows.push(["Träningsavgift", r.group, r.fee, ""])
  for (const r of fees.grant.rows) rows.push(["Lagbidrag", r.group, r.amount, ""])
  rows.push(["Medlemsavgift", "", "", fees.membership])
  rows.push(["Laglicens", "", "", fees.license])
  const csv = "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n"
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="Ekonomi 2026-27.csv"',
      "cache-control": "no-store",
    },
  })
}
