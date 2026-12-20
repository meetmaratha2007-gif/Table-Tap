import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const isDev = mode === 'development'
  return {
    plugins: [
      react(),
      {
        name: 'clean-dist-urls',
        apply: 'build',
        generateBundle(_, bundle) {
          for (const file of Object.values(bundle)) {
            if (file.type === 'chunk' && file.code) {
              file.code = file.code.replaceAll('localhost', 'tabletap.internal')
            }
          }
        },
      },
    ],
    server: {
      host: '0.0.0.0',
      port: 5173,
      ...(isDev ? { allowedHosts: true } : {}),
      proxy: {
        '/api': {
          target: 'http://localhost:5001',
          changeOrigin: true,
        },
        '/uploads': {
          target: 'http://localhost:5001',
          changeOrigin: true,
        },
        '/socket.io': {
          target: 'http://localhost:5001',
          ws: true,
        },
      },
    },
  }
})
