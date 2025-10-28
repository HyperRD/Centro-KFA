import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // 👇 habilita TLA en dev y build
  esbuild: {
    target: 'esnext',
    supported: {
      'top-level-await': true,
    },
  },
  build: {
    target: 'esnext',
    modulePreload: true,
  },
  optimizeDeps: {
    esbuildOptions: {
      target: 'esnext',
      supported: { 'top-level-await': true },
    },
  },
})
