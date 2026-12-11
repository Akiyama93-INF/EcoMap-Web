// Capa de abstracción de plataforma para EcoMap (Web, Capacitor Android y Tauri Desktop)

export function isTauri() {
  return typeof window !== 'undefined' && Boolean(window.__TAURI_INTERNALS__)
}

export function isCapacitorNative() {
  return (
    typeof window !== 'undefined' &&
    (window.Capacitor?.isNativePlatform?.() === true ||
      window.location.protocol === 'capacitor:')
  )
}

export function isWeb() {
  return !isTauri() && !isCapacitorNative()
}

function isAllowedExternalUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false
  try {
    const parsed = new URL(rawUrl)
    return (
      parsed.protocol === 'http:' ||
      parsed.protocol === 'https:' ||
      parsed.protocol === 'mailto:'
    )
  } catch {
    return false
  }
}

/**
 * Abre una URL externa o mailto: de forma segura según la plataforma actual.
 */
export async function openExternal(url) {
  if (!isAllowedExternalUrl(url)) return false

  if (isTauri()) {
    const { openUrl } = await import('@tauri-apps/plugin-opener')
    await openUrl(url)
    return true
  }

  if (url.startsWith('mailto:')) {
    window.location.href = url
    return true
  }

  window.open(url, '_blank', 'noopener,noreferrer')
  return true
}

/**
 * Handler reutilizable para enlaces externos en componentes React dentro de Tauri.
 * Fuera de Tauri deja actuar al enlace <a> estándar.
 */
export function handleExternalLink(event, url) {
  if (!isTauri()) return
  event.preventDefault()
  event.stopPropagation()
  void openExternal(url)
}
