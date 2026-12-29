import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

// Read real WebP widths so the browser can select an existing local thumbnail.
function webpWidth(file: string) {
  const bytes = readFileSync(file)
  for (let offset = 12; offset + 8 < bytes.length;) {
    const kind = bytes.toString('ascii', offset, offset + 4)
    const size = bytes.readUInt32LE(offset + 4)
    const data = offset + 8
    if (kind === 'VP8X') return bytes.readUIntLE(data + 4, 3) + 1
    if (kind === 'VP8L') return (bytes.readUInt32LE(data + 1) & 0x3fff) + 1
    if (kind === 'VP8 ') return bytes.readUInt16LE(data + 6) & 0x3fff
    offset += 8 + size + (size % 2)
  }
  return 0
}

const imageDirectory = fileURLToPath(new URL('./public/images/', import.meta.url))
const files = readdirSync(imageDirectory, { recursive: true }).map(String)
const imageFiles = new Set(files)
const variants = Object.fromEntries(files.filter(file => file.endsWith('.thumb.webp'))
  .flatMap(file => {
    const full = file.replace(/\.thumb\.webp$/, '.webp')
    if (!imageFiles.has(full)) return []
    const width = webpWidth(path.join(imageDirectory, full))
    const thumbnailWidth = webpWidth(path.join(imageDirectory, file))
    return width && thumbnailWidth ? [[`/images/${full.replaceAll('\\', '/')}`, {
      thumbnail: `/images/${file.replaceAll('\\', '/')}`, width, thumbnailWidth,
    }]] : []
  }))

// https://vite.dev/config/
export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react(), tailwindcss()],
  define: {
    __LOCAL_IMAGE_VARIANTS__: JSON.stringify(variants),
    __BUILD_YEAR__: new Date().getFullYear(),
  },
  // scripts/prerender.mjs reads the manifest to link each page's own files.
  build: isSsrBuild ? { copyPublicDir: false } : { manifest: true },
}))
