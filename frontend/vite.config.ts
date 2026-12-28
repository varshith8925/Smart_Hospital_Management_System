import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'vendor-forms',
              test: /node_modules\/(?:react-hook-form|@hookform\/resolvers|zod)(?:\/|$)/,
            },
            {
              name: 'vendor-charts',
              test: /node_modules\/(?:recharts|victory-vendor|d3-[^/]+)(?:\/|$)/,
            },
            { name: 'vendor', test: /node_modules/ },
          ],
        },
      },
    },
  },
})
