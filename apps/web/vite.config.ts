import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// @solana/web3.js imports `buffer`; without this alias Vite swaps in an empty
// Node-builtin stub and every PublicKey fails ("Invalid public key input").
const bufferPolyfill = fileURLToPath(new URL('../../node_modules/buffer/index.js', import.meta.url))

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    // lucide-react / fontsource hoist to the workspace root; keep one React copy.
    dedupe: ['react', 'react-dom'],
    alias: { buffer: bufferPolyfill },
  },
  optimizeDeps: {
    include: ['buffer', '@solana/web3.js'],
  },
  server: {
    host: '127.0.0.1',
    port: 5174,
  },
})
