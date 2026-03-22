import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: '/budgetor/',
  plugins: [react()],
  server: {
    proxy: {
      '/simplefin-proxy': {
        target: 'https://beta-bridge.simplefin.org',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/simplefin-proxy/, ''),
        secure: true,
      }
    }
  }
})
