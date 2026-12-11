import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// La CLI de Tauri define TAURI_ENV_PLATFORM al ejecutar beforeDevCommand/beforeBuildCommand.
// Sin esa variable (web/Netlify y Android/Capacitor) el build es idéntico al original.
const isTauri = Boolean(process.env.TAURI_ENV_PLATFORM)
const tauriDebug = Boolean(process.env.TAURI_ENV_DEBUG)

const webConfig = {
  plugins: [react()],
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
  },
}

export default defineConfig(isTauri ? tauriConfig : webConfig)
