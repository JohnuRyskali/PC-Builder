import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { normalizeCatalog } from './src/services/catalogNormalization.js'
import { defineConfig } from 'vite'

const projectRoot = dirname(fileURLToPath(import.meta.url))
const publicBase = '/PC-Builder/'
const readCatalogFile = (name) => JSON.parse(
  readFileSync(resolve(projectRoot, 'src', 'assets', 'data', name), 'utf8'),
)

const publicCatalog = normalizeCatalog({
  cpus: readCatalogFile('cpu.json'),
  motherboards: readCatalogFile('motherboard.json'),
  memory: readCatalogFile('memory.json'),
  videoCards: readCatalogFile('video-card.json'),
})

const publicCatalogEndpoints = new Map([
  ['api/public/components.json', JSON.stringify(publicCatalog)],
  ...publicCatalog.map((item) => [
    `api/public/components/${encodeURIComponent(String(item.id))}.json`,
    JSON.stringify(item),
  ]),
])

function applyQueryParams(catalog, searchParams) {
  const search = (searchParams.get('search') || '').trim().toLowerCase()
  const category = searchParams.get('category')
  const brand = searchParams.get('brand')
  const socket = searchParams.get('socket')
  const ramType = searchParams.get('ramType')
  const maxPrice = Number(searchParams.get('maxPrice'))
  const sort = searchParams.get('sort') || 'name-asc'
  const page = Math.max(1, Number(searchParams.get('page')) || 1)
  const pageSize = Math.max(1, Math.min(100, Number(searchParams.get('pageSize')) || 12))

  let items = catalog.filter((item) => (
    (!search || item.name.toLowerCase().includes(search))
    && (!category || category === 'All' || item.category === category)
    && (!brand || brand === 'All' || item.brand === brand)
    && (!socket || socket === 'All' || item.socket === socket)
    && (!ramType || ramType === 'All' || item.ram_type === ramType)
    && (!Number.isFinite(maxPrice) || maxPrice <= 0 || Number(item.price) <= maxPrice)
  ))

  items.sort((a, b) => {
    if (sort === 'price-desc') return (b.price || 0) - (a.price || 0)
    if (sort === 'price-asc') return (a.price || 0) - (b.price || 0)
    if (sort === 'name-desc') return b.name.localeCompare(a.name)
    if (sort === 'tdp-desc') return (b.tdp || 0) - (a.tdp || 0)
    if (sort === 'tdp-asc') return (a.tdp || 0) - (b.tdp || 0)
    return a.name.localeCompare(b.name)
  })

  const start = (page - 1) * pageSize
  return items.slice(start, start + pageSize)
}

function publicCatalogPlugin() {
  let buildVersion = ''

  return {
    name: 'public-catalog-endpoints',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const pathname = new URL(request.url || '/', 'http://vite.local').pathname
        const endpointPath = pathname.startsWith(publicBase)
          ? pathname.slice(publicBase.length)
          : pathname.replace(/^\/+/, '')
        if (endpointPath === 'api/public/components.json') {
          const searchParams = new URL(request.url || '/', 'http://vite.local').searchParams
          if (searchParams.size === 0) {
            response.statusCode = 200
            response.setHeader('Content-Type', 'application/json; charset=utf-8')
            response.setHeader('Cache-Control', 'no-store')
            response.end(JSON.stringify(publicCatalog))
            return
          }
          response.statusCode = 200
          response.setHeader('Content-Type', 'application/json; charset=utf-8')
          response.setHeader('Cache-Control', 'no-store')
          response.end(JSON.stringify(applyQueryParams(publicCatalog, searchParams)))
          return
        }
        const body = publicCatalogEndpoints.get(endpointPath)

        if (body === undefined) {
          next()
          return
        }

        response.statusCode = 200
        response.setHeader('Content-Type', 'application/json; charset=utf-8')
        response.setHeader('Cache-Control', 'no-store')
        response.end(body)
      })
    },
    generateBundle(_options, bundle) {
      publicCatalogEndpoints.forEach((source, fileName) => {
        this.emitFile({ type: 'asset', fileName, source })
      })

      const buildContents = Object.entries(bundle)
        .sort(([first], [second]) => first.localeCompare(second))
        .map(([fileName, output]) => {
          const contents = output.type === 'chunk' ? output.code : output.source
          return `${fileName}\0${contents}`
        })
        .join('\n')
      const version = createHash('sha256')
        .update(buildContents)
        .update(JSON.stringify(publicCatalog))
        .digest('hex')
        .slice(0, 12)
      buildVersion = version
    },
    closeBundle() {
      if (!buildVersion) return
      const serviceWorkerPath = resolve(projectRoot, 'dist', 'sw.js')
      const source = readFileSync(serviceWorkerPath, 'utf8')
      writeFileSync(
        serviceWorkerPath,
        source.replace('__BUILD_VERSION__', buildVersion),
      )
    },
  }
}

export default defineConfig({
  plugins: [react(), publicCatalogPlugin()],
  base: publicBase,
  build: {
    manifest: 'build-manifest.json',
  },
})
