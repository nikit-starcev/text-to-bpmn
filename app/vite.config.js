import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync, existsSync, readdirSync } from 'fs'
import { join, resolve } from 'path'

function fileApiPlugin() {
  return {
    name: 'file-api',
    configureServer(server) {
      server.middlewares.use('/api/load', (req, res) => {
        const url = new URL(req.url, `http://${req.headers.host}`)
        const filePath = url.searchParams.get('path')
        if (!filePath) {
          res.statusCode = 400
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: 'Missing "path" parameter' }))
          return
        }
        try {
          const fullPath = filePath.startsWith('/') ? filePath : resolve(process.cwd(), filePath)
          if (!existsSync(fullPath)) {
            res.statusCode = 404
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ error: `File not found: ${fullPath}` }))
            return
          }
          const content = readFileSync(fullPath, 'utf-8')
          res.setHeader('Content-Type', 'text/plain; charset=utf-8')
          res.end(content)
        } catch (e) {
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: e.message }))
        }
      })

      server.middlewares.use('/api/files', (req, res) => {
        const url = new URL(req.url, `http://${req.headers.host}`)
        const dirPath = url.searchParams.get('dir') || process.cwd()
        try {
          const fullPath = dirPath.startsWith('/') ? dirPath : resolve(process.cwd(), dirPath)
          const entries = readdirSync(fullPath, { withFileTypes: true })
          const files = entries
            .filter(e => e.isFile() && (e.name.endsWith('.bpmn') || e.name.endsWith('.dsl') || e.name.endsWith('.txt')))
            .map(e => e.name)
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ files, dir: fullPath }))
        } catch (e) {
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: e.message }))
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), fileApiPlugin()],
})