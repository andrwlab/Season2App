import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  base: (mode === 'production' || mode === 'rehearsal') ? '/Season2App/' : '/',
  plugins: [react()],
}))
