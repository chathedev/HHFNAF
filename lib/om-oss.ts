// Om oss is not public yet (Charlie 2026-11-29): the club approves the texts first.
// While OM_OSS_PUBLIC is false the page answers 404 on the public site and the menu links are
// hidden there; staging and the staging share link still show it. Flip to true to publish.
export const OM_OSS_PUBLIC = false

const PUBLIC_HOSTS = new Set(["www.harnosandshf.se", "harnosandshf.se"])

export const isPublicHost = (host: string | null | undefined) =>
  PUBLIC_HOSTS.has(String(host || "").split(":")[0].toLowerCase())

// For client components: show the link only where the page itself is visible.
export const omOssVisibleOn = (hostname: string) => OM_OSS_PUBLIC || (hostname !== "" && !isPublicHost(hostname))
