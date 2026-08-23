import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/evaluate': 'http://localhost:8000',
      '/review': 'http://localhost:8000',
      '/update_progress': 'http://localhost:8000',
      '/suggest': 'http://localhost:8000',
      '/signup': 'http://localhost:8000',
      '/login': 'http://localhost:8000',
      '/decks': 'http://localhost:8000'
    }
  }
})
