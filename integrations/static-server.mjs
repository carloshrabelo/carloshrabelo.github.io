import { createServer } from "node:http"
import { readFile } from "node:fs/promises"
import { extname, join, normalize } from "node:path"

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".pdf": "application/pdf",
}

/** Minimal static file server for the build output (no extra dependency). */
export async function serveStatic(root) {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost")
    let file = normalize(join(root, decodeURIComponent(url.pathname)))
    if (!file.startsWith(root)) return res.writeHead(403).end()
    if (file.endsWith("/")) file += "index.html"
    try {
      const body = await readFile(file)
      res.writeHead(200, {
        "content-type": types[extname(file)] ?? "application/octet-stream",
      })
      res.end(body)
    } catch {
      res.writeHead(404).end()
    }
  })
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve))
  return server
}
