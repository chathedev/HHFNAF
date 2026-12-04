// Om oss is public (Charlie 2026-12-04, released with the new menu). Set OM_OSS_PUBLIC to false
// to hide it again: the page then answers 404 on the public site and the menu links are hidden
// there, while staging and the staging share link still show it.
export const OM_OSS_PUBLIC = true

const PUBLIC_HOSTS = new Set(["www.harnosandshf.se", "harnosandshf.se"])

export const isPublicHost = (host: string | null | undefined) =>
  PUBLIC_HOSTS.has(String(host || "").split(":")[0].toLowerCase())

// For client components: show the link only where the page itself is visible.
export const omOssVisibleOn = (hostname: string) => OM_OSS_PUBLIC || (hostname !== "" && !isPublicHost(hostname))
