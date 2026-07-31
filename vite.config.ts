import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  base: '/EleksMaker-TF-05-Editor/',
  plugins: [react()],
})
