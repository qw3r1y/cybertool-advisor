import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// GitHub Pages serves the site from /<repo-name>/, so production builds need that base.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/cybertool-advisor/' : '/',
  plugins: [react(), tailwindcss()],
}))
