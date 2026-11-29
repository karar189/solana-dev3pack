import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { createRequire } from 'node:module'
import { defineConfig } from 'vite'

// @solana/web3.js imports `buffer`; without this alias Vite swaps in an empty
// Node-builtin stub and every PublicKey fails ("Invalid public key input").
const require = createRequire(import.meta.url)
const bufferPolyfill = require.resolve('buffer/')

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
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
