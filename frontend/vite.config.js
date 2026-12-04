import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Le proxy redirige /api vers Django (port 8000) pour éviter les problèmes CORS en développement
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { '/api': 'http://127.0.0.1:8000' } },
})
