// Cliente JS para iniciar sesión con Google en EcoMap Desktop (loopback + PKCE en Rust)

import { isTauri } from './index'

/**
 * Inicia el flujo OAuth de Google mediante navegador externo, loopback y PKCE.
 * Retorna `{ idToken }` o `null` si el usuario canceló.
 */
export async function desktopSignInWithGoogle() {
  if (!isTauri()) return null

  try {
    const { invoke } = await import('@tauri-apps/api/core')
    const result = await invoke('google_oauth_sign_in')
    if (!result?.idToken) return null
    return { idToken: result.idToken }
  } catch (error) {
    const msg = typeof error === 'string' ? error : error?.message ?? ''
    if (msg.includes('CANCELLED')) {
      return null
    }
    throw new Error(msg || 'No se pudo completar el inicio de sesión con Google en escritorio.')
  }
}
