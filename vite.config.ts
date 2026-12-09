import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    // Lets the dev server be reached through an ngrok tunnel (Vite blocks unknown Host headers).
    allowedHosts: ['ab97-2401-4900-1c54-9636-b6de-e656-94c5-800a.ngrok-free.app'],
  },
  build: {
    target: 'es2020',
    rollupOptions: {
      output: {
        // Keep the 3D stack in its own chunk so the HTML shell + loader paint
        // before the heavy code arrives. The scene is also React.lazy()'d.
        manualChunks: {
          vendor: ['react', 'react-dom', 'zustand'],
          three: ['three'],
          r3f: ['@react-three/fiber', '@react-three/drei'],
          rapier: ['@react-three/rapier', '@dimforge/rapier3d-compat'],
        },
      },
    },
  },
})
