import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
// `base` controls the public path. For GitHub Pages we publish under
// `/<repo>/`, so the deploy workflow passes BASE_PATH=/<repo>/.
// Locally and for other hosts (Netlify/Vercel/Cloudflare) it stays `/`.
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [react()],
  preview: {
    // Allow any host for the local preview server so tunnels (localtunnel,
    // cloudflare, ngrok) can serve the built site over the public internet.
    allowedHosts: true,
  },
  test: {
    environment: 'node',
    globals: true,
  },
})
