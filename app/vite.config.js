import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// After each build, writes dist/sw.js: the service worker, filled in with
// the list of files the build produced. The browser stores those files, so
// the app opens without internet. A new build changes the version, which
// makes phones fetch the new files and drop the old ones.
function serviceWorker() {
  let outDir
  return {
    name: 'coffeen-service-worker',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir
    },
    closeBundle() {
      const files = readdirSync(outDir, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile() && entry.name !== 'sw.js')
        .map((entry) => relative(outDir, join(entry.parentPath, entry.name)).replaceAll('\\', '/'))
        .sort()
      const hash = createHash('sha256')
      for (const file of files) hash.update(file).update(readFileSync(join(outDir, file)))
      const assets = ['./', ...files.filter((f) => f !== 'index.html').map((f) => `./${f}`)]
      const source = readFileSync('src/sw.template.js', 'utf8')
        .replace('__VERSION__', hash.digest('hex').slice(0, 12))
        .replace('__ASSETS__', JSON.stringify(assets))
      writeFileSync(join(outDir, 'sw.js'), source)
    },
  }
}

// Copied from Nextodo's vite.config.js.
export default defineConfig({
  base: './', // relative paths, so the app works at any address it is hosted on
  build: { outDir: 'dist', emptyOutDir: true },
  plugins: [react(), serviceWorker()],
  // The illustrations live in ../design/illustrations (their one source);
  // the dev server may read that folder.
  server: { fs: { allow: ['..'] } },
  test: { include: ['src/**/*.test.js', 'server/**/*.test.js'] },
})
