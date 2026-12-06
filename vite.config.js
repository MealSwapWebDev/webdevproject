import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from "path"
import devApiPlugin from "./vite-dev-api-plugin.js"

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), devApiPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '/src'),
      events: path.resolve(__dirname, './node_modules/events/events.js'),
    },
  },
})