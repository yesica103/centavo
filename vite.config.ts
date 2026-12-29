import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', 'VITE_')
  // Todo lo que empieza por VITE_ queda visible en la página publicada.
  if (env.VITE_SUPABASE_KEY?.startsWith('sb_secret_')) {
    throw new Error('VITE_SUPABASE_KEY es una clave secreta. Usa la "publishable key".')
  }
  return { base: './', plugins: [react()] }
})
