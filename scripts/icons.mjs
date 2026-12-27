// Generates the favicons and app icons in public/ from src/assets/icon.png
// (512×512). Run with `npm run icons` after changing the source image.
// Palette PNGs are a fraction of the size of the full-colour originals; the
// .ico (16, 32 and 48 px) serves browsers and tools that ask for /favicon.ico.
import { mkdir, writeFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import sharp from "sharp"

const source = fileURLToPath(new URL("../src/assets/icon.png", import.meta.url))
const publicDir = new URL("../public/", import.meta.url)

const png = (size) =>
  sharp(source)
    .resize(size, size, { kernel: "lanczos3" })
    .png({ palette: true, quality: 90, effort: 10, compressionLevel: 9 })
    .toBuffer()

/** ICO container holding PNG images (supported by every current browser). */
function ico(images) {
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(images.length, 4)
  let offset = 6 + 16 * images.length
  const entries = images.map(({ size, data }) => {
    const entry = Buffer.alloc(16)
    entry.writeUInt8(size >= 256 ? 0 : size, 0)
    entry.writeUInt8(size >= 256 ? 0 : size, 1)
    entry.writeUInt16LE(1, 4)
    entry.writeUInt16LE(32, 6)
    entry.writeUInt32LE(data.length, 8)
    entry.writeUInt32LE(offset, 12)
    offset += data.length
    return entry
  })
  return Buffer.concat([header, ...entries, ...images.map(({ data }) => data)])
}

const icoSizes = [16, 32, 48]
const icoImages = await Promise.all(
  icoSizes.map(async (size) => ({ size, data: await png(size) }))
)

await mkdir(new URL("icons/", publicDir), { recursive: true })
const outputs = {
  "favicon.ico": ico(icoImages),
  "favicon-32x32.png": await png(32),
  "icons/icon-180x180.png": await png(180),
  "icons/icon-192x192.png": await png(192),
  "icons/icon-512x512.png": await png(512),
}
for (const [file, data] of Object.entries(outputs)) {
  await writeFile(new URL(file, publicDir), data)
  console.log(`${file}  ${(data.length / 1024).toFixed(1)} KB`)
}
