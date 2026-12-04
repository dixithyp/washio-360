import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { SECURITY_HEADERS } from './security-headers.js'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
  ],
  server: {
    // Lets a phone on the same Wi-Fi open the dev server (for testing QR codes)
    host: true,
  },
  // `npm run preview` sends the same security headers as the live site, so they can be tested
  preview: {
    headers: SECURITY_HEADERS,
  },
  // Automated tests (npm test)
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.{js,jsx}'],
    exclude: ['tests/rules/**'],
    setupFiles: ['tests/setup.js'],
  },
})
