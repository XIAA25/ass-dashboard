import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// The browser must only ever see one origin: the login cookies are SameSite=Lax and the backend has no CORS
// configuration. In development the dev server forwards /api to the backend; in production nginx does the same
// (nginx.conf). `loadEnv` rather than `process.env`, so this file needs no Node type definitions.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', 'VITE_')

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      strictPort: true,
      proxy: {
        '/api': {
          target: env.VITE_API_TARGET ?? 'http://localhost:8080',
          changeOrigin: true,
        },
      },
    },
  }
})
