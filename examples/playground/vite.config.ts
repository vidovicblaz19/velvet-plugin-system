import { defineConfig } from 'vite'
import { devtools } from '@tanstack/devtools-vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import viteTsConfigPaths from 'vite-tsconfig-paths'
import { nodePolyfills } from 'vite-plugin-node-polyfills'

const config = defineConfig({
  server: {
    fs: {
      allow: ['../..'],
    },
    middlewareMode: false,
  },
  preview: {
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    },
  },
  optimizeDeps: {
    exclude: [
      'quickjs-emscripten',
      '@jitl/quickjs-wasmfile-release-sync',
      '@jitl/quickjs-ng-wasmfile-release-sync'
    ],
  },
  worker: {
    format: 'es',
  },
  build: {
    target: 'es2019',
  },
  esbuild: {
    target: 'es2019',
  },
  plugins: [
    nodePolyfills({
      include: ['buffer', 'process', 'util', 'events', 'stream', 'path'],
      globals: {
        Buffer: true,
        process: true,
      },
    }),
    devtools(),
    viteTsConfigPaths({
      projects: ['./tsconfig.json'],
    }),
    tanstackStart(),
    viteReact({
      babel: {
        plugins: ['babel-plugin-react-compiler'],
      },
    })
  ],
})

export default config
