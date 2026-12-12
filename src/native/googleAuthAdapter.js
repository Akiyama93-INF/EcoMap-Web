// Native Google identity only. Firebase session/profile handling stays in authService.
export const GOOGLE_WEB_CLIENT_ID = '424454747908-cbv62dro9sc6vqku3ijkd90cb3o1667d.apps.googleusercontent.com'

function nativeError(code, message, cause) {
  const error = new Error(message)
  error.code = code
  if (cause !== undefined) error.cause = cause
  return error
}

export function createNativeGoogleAuth({
  loadPlugin = async () => (await import('@capgo/capacitor-social-login')).SocialLogin,
} = {}) {
  let initialization
  const initialize = () => {
    if (!initialization) {
      initialization = Promise.resolve().then(loadPlugin).then(async (plugin) => {
        await plugin.initialize({ google: { webClientId: GOOGLE_WEB_CLIENT_ID, mode: 'online' } })
        return plugin
      }).catch((error) => {
        initialization = undefined // Allow retry after a transient initialization failure.
        throw error
      })
    }
    return initialization
  }

  return {
    async signIn() {
      let response
      try {
        const plugin = await initialize()
        response = await plugin.login({ provider: 'google', options: { scopes: ['profile', 'email'] } })
      } catch (error) {
        // Capgo 8.7.5 uses this explicit code; unrelated failures remain errors.
        if (error?.code === 'USER_CANCELLED') return null
        throw nativeError('native-google/sign-in-failed', 'No se pudo iniciar sesión con Google. Inténtalo de nuevo.', error)
      }
      if (response?.provider !== 'google' || response.result?.responseType !== 'online') {
        throw nativeError('native-google/invalid-response', 'Google devolvió una respuesta de autenticación no válida.')
      }
      const idToken = response.result.idToken
      if (typeof idToken !== 'string' || !idToken.trim()) {
        throw nativeError('native-google/missing-id-token', 'Google no devolvió un token de identidad. Inténtalo de nuevo.')
      }
      // Firebase verifies this ID token; an accessToken/serverAuthCode is not a substitute.
      return idToken
    },

    async signOut() {
      try {
        const plugin = await initialize()
        await plugin.logout({ provider: 'google' })
      } catch (error) {
        throw nativeError('native-google/sign-out-failed', 'No se pudo cerrar la sesión nativa de Google.', error)
      }
    },
  }
}

export default createNativeGoogleAuth()
