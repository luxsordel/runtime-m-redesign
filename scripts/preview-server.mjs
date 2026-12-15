import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { once } from 'node:events';

// Only the generated preview is served, on a random loopback port for the duration of a test.
export async function servePreview() {
  const root = '.local/preview';
  const files = new Map();
  const types = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', webp: 'image/webp', woff2: 'font/woff2' };
  for (const dir of ['', 'media/', 'covers/']) {
    for (const item of await readdir(root + '/' + dir, { withFileTypes: true })) {
      const ext = item.name.split('.').at(-1);
      if (item.isFile() && Object.hasOwn(types, ext)) files.set('/' + dir + item.name, types[ext]);
    }
  }
  const server = createServer(async (req, res) => {
    const name = req.url === '/' ? '/index.html' : req.url;
    if (req.method !== 'GET' || !files.has(name)) {
      res.writeHead(404).end();
      return;
    }
    try {
      const body = await readFile(root + name);
      res.writeHead(200, {
        'Content-Type': files.get(name), 'Content-Length': body.length,
        'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow'
      }).end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return {
    origin: 'http://127.0.0.1:' + server.address().port,
    close: () => { server.close(); server.closeAllConnections(); }
  };
}
