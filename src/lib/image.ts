/** Serve a local image through the Netlify Image CDN at a given width. */
export function cdn(src: string, width: number): string {
  return `/.netlify/images?url=${encodeURIComponent(src)}&w=${width}&fm=webp&q=78`
}
