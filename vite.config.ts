import { writeFileSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'

import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
import vueDevTools from 'vite-plugin-vue-devtools'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'

type MockResponse = { code: number; message: string; data: unknown }
type MockRequestHandler = (request: Request) => Promise<MockResponse | null>

const apiMockPlugin = (): Plugin => ({
  name: 'local-api-mock',
  configureServer(server) {
    let mockHandlerPromise: Promise<MockRequestHandler> | undefined
    const loadMockHandler = () => {
      mockHandlerPromise ??= server.ssrLoadModule('/src/mock/index.ts').then((module) => {
        const handler = module.handleMockRequest
        if (typeof handler !== 'function') {
          throw new TypeError('Mock request handler is not available')
        }
        return handler as MockRequestHandler
      })
      return mockHandlerPromise
    }

    server.middlewares.use((request, response, next) => {
      if (request.headers['x-use-mock'] !== 'true') return next()

      const url = new URL(request.url ?? '/', 'http://localhost')
      if (!url.pathname.startsWith('/api/')) return next()

      void (async () => {
        const headers = new Headers()
        Object.entries(request.headers).forEach(([name, value]) => {
          if (typeof value === 'string') headers.set(name, value)
          else if (Array.isArray(value)) headers.set(name, value.join(', '))
        })

        const method = request.method ?? 'GET'
        const chunks: Buffer[] = []
        if (method !== 'GET' && method !== 'HEAD') {
          for await (const chunk of request) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
          }
        }

        const body = chunks.length ? Buffer.concat(chunks).toString('utf8') : undefined
        const mockRequest = new Request(url, { method, headers, body })
        const handleMockRequest = await loadMockHandler()
        const result = await handleMockRequest(mockRequest)
        if (!result) {
          next()
          return
        }

        response.statusCode = 200
        response.setHeader('Content-Type', 'application/json; charset=utf-8')
        response.end(JSON.stringify(result))
      })().catch((error: unknown) => {
        next(error instanceof Error ? error : new Error(String(error)))
      })
    })
  },
})

const screensJsonPlugin = (): Plugin => ({
  name: 'screens-json-write',
  configureServer(server) {
    server.middlewares.use('/api/screens', (request, response, next) => {
      if (request.method !== 'POST') return next()

      let body = ''
      request.on('data', (chunk: Buffer) => {
        body += chunk.toString('utf8')
      })
      request.on('end', () => {
        try {
          const data = JSON.parse(body) as unknown
          if (!Array.isArray(data)) throw new TypeError('大屏配置必须是数组')
          writeFileSync(fileURLToPath(new URL('./public/screens.json', import.meta.url)), body, 'utf8')
          response.setHeader('Content-Type', 'application/json; charset=utf-8')
          response.end(JSON.stringify({ success: true }))
        } catch (error) {
          response.statusCode = 400
          response.setHeader('Content-Type', 'application/json; charset=utf-8')
          response.end(
            JSON.stringify({
              success: false,
              message: error instanceof Error ? error.message : String(error),
            }),
          )
        }
      })
    })
  },
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    apiMockPlugin(),
    screensJsonPlugin(),
    vue(),
    vueJsx(),
    vueDevTools(),
    AutoImport({
      resolvers: [ElementPlusResolver()],
      imports: ['vue', 'vue-router', '@vueuse/core'],
      dts: 'src/auto-imports.d.ts',
    }),
    Components({
      resolvers: [ElementPlusResolver()],
      dts: 'src/components.d.ts',
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
