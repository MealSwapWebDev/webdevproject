import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from "path"
import devApiPlugin from "./vite-dev-api-plugin.js"

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), devApiPlugin()],
  resolve: {
    alias: {
      // "./src" (relative): "/src" would resolve to the drive root instead.
      '@': path.resolve(__dirname, './src'),
      events: path.resolve(__dirname, './node_modules/events/events.js'),
    },
  },
})
