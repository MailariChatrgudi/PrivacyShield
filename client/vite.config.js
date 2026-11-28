// vite.config.js
// Vite build config for the React client.
// @tailwindcss/vite is the Tailwind v4 plugin — no tailwind.config.js needed.

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(), // Tailwind v4: reads CSS @import and @theme, no config file
  ],
  server: {
    port: 5173,
    // Proxy API calls to the Express server in dev so the client doesn't need
    // CORS on /api — simpler during development.
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
});
