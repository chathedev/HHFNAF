// The club's knowledge base (panel.harnosandshf.se, pm2 hhf-kunskap). Not public yet
// (Charlie 2026-11-30): links show only where it can be opened. Flip KB_PUBLIC when it goes live.
export const KB_PUBLIC = false

// Hosts that may open the knowledge base before it is public: the staging names, the staging
// share links and local checks. Everything else (the public site, but also Next's own internal
// requests such as the image optimizer, which carry no Host) gets a 404 from proxy.ts.
export function kbAllowedOnHost(hostname: string | null | undefined): boolean {
  if (KB_PUBLIC) return true
  const host = String(hostname || "").split(":")[0].toLowerCase()
  return /(^|\.)staging\.harnosandshf\.se$|^(www|panel)-staging\.harnosandshf\.se$/.test(host) || host === "localhost" || host === "127.0.0.1"
}

// Where the knowledge base is for a given site hostname, or null when it should not be linked.
// The share host links to /kunskapsbank, which nginx turns into the knowledge base share link
// (the token lives in nginx, never in this bundle).
export function kbHrefFor(hostname: string): string | null {
  const host = hostname.toLowerCase()
  // Public site: only once it is released (then on its own address).
  if (host === "www.harnosandshf.se" || host === "harnosandshf.se") return KB_PUBLIC ? "https://panel.harnosandshf.se/" : null
  // Staging, the staging share link and the panel staging hosts serve it from this same app.
  if (/(^|\.)staging\.harnosandshf\.se$|^(www|panel)-staging\.harnosandshf\.se$/.test(host)) return "/kunskapsbank"
  return null
}
