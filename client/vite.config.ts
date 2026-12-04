import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const CLIENT_PORT = 3000

export default defineConfig({
  plugins: [react()],
  server: { host: true, port: CLIENT_PORT, strictPort: true },
})
