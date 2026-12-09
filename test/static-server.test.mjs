import assert from 'node:assert/strict'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { afterEach, beforeEach } from 'node:test'
import { createStaticServer } from '../server/static-server.mjs'

let server
let root
let origin

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'wordsprint-server-'))
  await mkdir(join(root, '_astro'), { recursive: true })
  await writeFile(join(root, 'index.html'), '<title>WordSprint</title>')
  await writeFile(join(root, 'health.txt'), 'wordsprint-ok\n')
  await writeFile(join(root, '_astro', 'app.js'), 'console.log("ok")')

  server = createStaticServer({ root, basePath: '/wordsprint' })
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
  const address = server.address()
  origin = `http://127.0.0.1:${address.port}`
})

afterEach(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve))
  }
  if (root) {
    await rm(root, { recursive: true, force: true })
  }
})

test('serves built files below the configured base path', async () => {
  const response = await fetch(`${origin}/wordsprint/`)

  assert.equal(response.status, 200)
  assert.match(await response.text(), /WordSprint/)
  assert.match(response.headers.get('content-type'), /^text\/html/)
})

test('exposes an application-specific health file', async () => {
  const response = await fetch(`${origin}/wordsprint/health.txt`)

  assert.equal(response.status, 200)
  assert.equal(await response.text(), 'wordsprint-ok\n')
})

test('redirects the base path to its trailing-slash form', async () => {
  const response = await fetch(`${origin}/wordsprint`, { redirect: 'manual' })

  assert.equal(response.status, 308)
  assert.equal(response.headers.get('location'), '/wordsprint/')
})

test('does not serve files outside the base path', async () => {
  const response = await fetch(`${origin}/health.txt`)

  assert.equal(response.status, 404)
})

test('returns 404 for missing files', async () => {
  const response = await fetch(`${origin}/wordsprint/missing.txt`)

  assert.equal(response.status, 404)
})

test('sets immutable cache headers for Astro assets', async () => {
  const response = await fetch(`${origin}/wordsprint/_astro/app.js`)

  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'public, max-age=31536000, immutable')
})
