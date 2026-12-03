// Writes the app's icon files from design/icon.svg.
// Run with: node scripts/make-icons.mjs   (from app/; uses Playwright's Chromium)
//
// Home-screen icons are drawn full-bleed (square corners): the phone cuts its
// own shape. Adapted from Nextodo's scripts/make-icons.mjs.
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright') // pre-installed, not a dependency

const root = new URL('../../', import.meta.url)
const icon = readFileSync(new URL('design/icon.svg', root), 'utf8')
const fullBleed = (svg) => svg.replace('rx="112"', 'rx="0"')

const outputs = [
  ['app/public/favicon-16.png', icon, 16],
  ['app/public/favicon-32.png', icon, 32],
  ['app/public/favicon-48.png', icon, 48],
  ['app/public/icon-192.png', fullBleed(icon), 192],
  ['app/public/icon-512.png', fullBleed(icon), 512],
  ['app/public/apple-touch-icon.png', fullBleed(icon), 180],
]

const browser = await chromium.launch()
const page = await browser.newPage()
for (const [file, svg, size] of outputs) {
  await page.setViewportSize({ width: size, height: size })
  const sized = svg.replace('<svg ', `<svg width="${size}" height="${size}" style="display:block" `)
  await page.setContent(`<html style="overflow:hidden"><body style="margin:0;background:transparent">${sized}</body></html>`)
  writeFileSync(new URL(file, root), await page.screenshot({ omitBackground: true }))
  console.log('wrote', file)
}
await browser.close()

// favicon.ico: the three tab-sized PNGs in one file. An .ico is a small table
// (sizes and where each image starts) followed by the images.
const sizes = [16, 32, 48]
const pngs = sizes.map((s) => readFileSync(new URL(`app/public/favicon-${s}.png`, root)))
const header = Buffer.alloc(6 + 16 * sizes.length)
header.writeUInt16LE(0, 0)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(sizes.length, 4)
let offset = header.length
sizes.forEach((s, i) => {
  const at = 6 + 16 * i
  header.writeUInt8(s, at)
  header.writeUInt8(s, at + 1)
  header.writeUInt16LE(1, at + 4)
  header.writeUInt16LE(32, at + 6)
  header.writeUInt32LE(pngs[i].length, at + 8)
  header.writeUInt32LE(offset, at + 12)
  offset += pngs[i].length
})
writeFileSync(new URL('app/public/favicon.ico', root), Buffer.concat([header, ...pngs]))
console.log('wrote app/public/favicon.ico')

copyFileSync(new URL('design/icon.svg', root), new URL('app/public/icon.svg', root))
console.log('wrote app/public/icon.svg')
