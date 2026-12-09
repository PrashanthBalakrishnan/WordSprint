import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'

const CONTENT_TYPES = new Map([
  ['.css', 'text/css; charset=utf-8'],
  ['.gif', 'image/gif'],
  ['.html', 'text/html; charset=utf-8'],
  ['.ico', 'image/x-icon'],
  ['.jpeg', 'image/jpeg'],
  ['.jpg', 'image/jpeg'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.png', 'image/png'],
  ['.svg', 'image/svg+xml'],
  ['.txt', 'text/plain; charset=utf-8'],
  ['.webp', 'image/webp'],
  ['.woff', 'font/woff'],
  ['.woff2', 'font/woff2']
])

function normalizeBasePath(basePath) {
  const normalized = `/${String(basePath || '/wordsprint').replace(/^\/+|\/+$/g, '')}`
  return normalized === '/' ? '' : normalized
}

function sendError(response, statusCode, message) {
  response.writeHead(statusCode, { 'content-type': 'text/plain; charset=utf-8' })
  response.end(message)
}

function safeFilePath(root, relativePath) {
  const resolvedRoot = resolve(root)
  const filePath = resolve(resolvedRoot, `.${sep}${relativePath}`)
  const rootPrefix = resolvedRoot.endsWith(sep) ? resolvedRoot : `${resolvedRoot}${sep}`
  return filePath === resolvedRoot || filePath.startsWith(rootPrefix) ? filePath : null
}

export function createStaticServer({
  root = resolve(process.cwd(), 'dist'),
  basePath = '/wordsprint'
} = {}) {
  const staticRoot = resolve(root)
  const routeBase = normalizeBasePath(basePath)

  return createServer(async (request, response) => {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.setHeader('allow', 'GET, HEAD')
      sendError(response, 405, 'Method not allowed')
      return
    }

    let pathname
    try {
      pathname = decodeURIComponent(new URL(request.url || '/', 'http://localhost').pathname)
    } catch {
      sendError(response, 400, 'Invalid URL')
      return
    }

    if (routeBase && pathname === routeBase) {
      response.writeHead(308, { location: `${routeBase}/` })
      response.end()
      return
    }

    if (routeBase && !pathname.startsWith(`${routeBase}/`)) {
      sendError(response, 404, 'Not found')
      return
    }

    const routePath = routeBase ? pathname.slice(routeBase.length) : pathname
    let relativePath = routePath.replace(/^\/+/, '')
    if (!relativePath || relativePath.endsWith('/')) {
      relativePath = `${relativePath}index.html`
    }

    const filePath = safeFilePath(staticRoot, relativePath)
    if (!filePath) {
      sendError(response, 403, 'Forbidden')
      return
    }

    let fileStat
    try {
      fileStat = await stat(filePath)
    } catch {
      sendError(response, 404, 'Not found')
      return
    }

    if (!fileStat.isFile()) {
      sendError(response, 404, 'Not found')
      return
    }

    response.statusCode = 200
    response.setHeader('content-type', CONTENT_TYPES.get(extname(filePath).toLowerCase()) || 'application/octet-stream')
    response.setHeader('content-length', fileStat.size)
    response.setHeader('x-content-type-options', 'nosniff')
    response.setHeader(
      'cache-control',
      filePath.includes(`${sep}_astro${sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache'
    )

    if (request.method === 'HEAD') {
      response.end()
      return
    }

    createReadStream(filePath)
      .on('error', () => {
        if (!response.headersSent) {
          sendError(response, 500, 'Failed to read file')
        } else {
          response.destroy()
        }
      })
      .pipe(response)
  })
}

export function startStaticServer() {
  const host = process.env.HOST || '127.0.0.1'
  const port = Number(process.env.APP_PORT || 3100)

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`APP_PORT must be an integer from 1 to 65535; received "${process.env.APP_PORT}"`)
  }

  const server = createStaticServer({
    root: process.env.STATIC_ROOT ? resolve(process.env.STATIC_ROOT) : undefined,
    basePath: process.env.BASE_PATH || '/wordsprint'
  })

  server.listen(port, host, () => {
    console.log(`WordSprint listening at http://${host}:${port}/wordsprint/`)
  })

  const shutdown = () => server.close(() => process.exit(0))
  process.once('SIGINT', shutdown)
  process.once('SIGTERM', shutdown)

  return server
}

const isMainModule = process.argv[1]
  && pathToFileURL(resolve(process.argv[1])).href === import.meta.url

if (isMainModule) {
  startStaticServer()
}
