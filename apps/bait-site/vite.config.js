import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// @solana/web3.js needs the npm `buffer` package, not Vite's empty Node stub.
const bufferPolyfill = fileURLToPath(new URL('../../node_modules/buffer/index.js', import.meta.url))

export default defineConfig({
  resolve: { alias: { buffer: bufferPolyfill } },
  optimizeDeps: { include: ['buffer', '@solana/web3.js'] },
  server: { host: '127.0.0.1', port: 5175 },
})
