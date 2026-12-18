/** Resolve local public images using Vite's deployment base path. */
export function cdn(src: string, _width: number): string {
  const path = src.replace(/^\/+/, '')
  return `${import.meta.env.BASE_URL}${path}`
}
