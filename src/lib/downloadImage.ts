function fileName(url: string): string {
  const last = new URL(url, window.location.href).pathname.split('/').pop() || 'image'
  try {
    return decodeURIComponent(last)
  } catch {
    return last
  }
}

/**
 * Saves an image that lives on another origin. `<a download>` is ignored
 * across origins, so the file is fetched and saved from a blob. If the image
 * host refuses the cross-origin fetch, the image is opened in a new tab
 * instead, where the browser's own "save image" still works.
 */
export async function downloadImage(url: string): Promise<void> {
  try {
    const res = await fetch(url)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const objectUrl = URL.createObjectURL(await res.blob())
    const a = document.createElement('a')
    a.href = objectUrl
    a.download = fileName(url)
    a.click()
    URL.revokeObjectURL(objectUrl)
  } catch {
    window.open(url, '_blank', 'noopener,noreferrer')
  }
}
