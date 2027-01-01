// Serve the same base path and 404 document as GitHub Pages.
import http from 'node:http';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
const root = path.resolve(process.argv[2] || 'dist');
const port = Number(process.argv[3] || 4173);
const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};
http
  .createServer(async (req, res) => {
    const base = '/Season2App/';
    const pathname = new URL(req.url, 'http://localhost').pathname;
    if (!pathname.startsWith(base)) {
      res.writeHead(404).end();
      return;
    }
    const file = path.resolve(root, pathname.slice(base.length) || 'index.html');
    if (!file.startsWith(root + path.sep)) {
      res.writeHead(403).end();
      return;
    }
    try {
      const bytes = await readFile(file);
      const compress =
        /\.(html|js|css|svg)$/.test(file) && req.headers['accept-encoding']?.includes('gzip');
      res
        .writeHead(200, {
          'Content-Type': mime[path.extname(file)] || 'application/octet-stream',
          'Cache-Control': file.includes('/assets/') ? 'public, max-age=3600' : 'no-cache',
          ...(compress ? { 'Content-Encoding': 'gzip' } : {}),
        })
        .end(compress ? gzipSync(bytes) : bytes);
    } catch {
      res
        .writeHead(404, { 'Content-Type': 'text/html' })
        .end(await readFile(path.join(root, '404.html')));
    }
  })
  .listen(port, '127.0.0.1', () =>
    console.log('Review at http://127.0.0.1:' + port + '/Season2App/volleyball/season-3/'),
  );
