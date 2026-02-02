// Global script cache
const scriptCache = new Map<string, Promise<string>>()

export async function fetchScript(url: string): Promise<string> {
  if (scriptCache.has(url)) {
    return scriptCache.get(url)!
  }

  const promise = fetch(url).then(r => {
    if (!r.ok) throw new Error(`Failed to load script: ${r.statusText}`)
    return r.text()
  })

  scriptCache.set(url, promise)
  return promise
}
