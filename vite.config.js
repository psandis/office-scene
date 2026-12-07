import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ command }) => ({
  plugins: [react()],
  assetsInclude: ['**/*.glb'],
  base: command === 'build' ? '/office-scene/' : '/',
  server: {
    port: 4444,
  },
  // The tests of whole days walk through every second of them; a slower machine needs more time.
  test: {
    testTimeout: 60000,
  },
}))
