import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// La CLI de Tauri define TAURI_ENV_PLATFORM al ejecutar beforeDevCommand/beforeBuildCommand.
// Sin esa variable (web/Netlify y Android/Capacitor) el build es idéntico al original.
const isTauri = Boolean(process.env.TAURI_ENV_PLATFORM)
const tauriDebug = Boolean(process.env.TAURI_ENV_DEBUG)

const rollupOutput = {
  // SDK boundaries give stable caches without changing initialization/auth logic.
  manualChunks(id) {
    const path = id.replaceAll('\\', '/')
    // Keep Firebase's public re-export entry points with their SDK implementation.
    // Putting those entry points in core would create a core <-> service cycle.
    const service = path.match(/\/node_modules\/(?:@firebase|firebase)\/(firestore|auth|storage)\//)?.[1]
    if (service) return `firebase-${service}`
    if (path.includes('/node_modules/@firebase/') || path.includes('/node_modules/firebase/')) return 'firebase-core'
  },
}

const webConfig = {
  plugins: [react()],
  build: {
    rollupOptions: {
      output: rollupOutput,
    },
  },
  server: {
    port: 5173,
    open: true,
    watch: { ignored: ['**/src-tauri/**'] },
  },
}

const tauriConfig = {
  plugins: [react()],
  clearScreen: false,
  envPrefix: ['VITE_', 'TAURI_ENV_'],
  server: {
    port: 5173,
    strictPort: true,
    open: false,
    watch: { ignored: ['**/src-tauri/**'] },
  },
  build: {
    // WebView2 (Chromium) en Windows
    target: 'chrome105',
    minify: tauriDebug ? false : 'esbuild',
    sourcemap: tauriDebug,
    rollupOptions: {
      output: rollupOutput,
    },
  },
}

export default defineConfig(isTauri ? tauriConfig : webConfig)
