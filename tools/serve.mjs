// Local server for the game and the balance lab. Reachable from this computer only.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url)).replace(/[\\/]$/, ''),
  PORT = +process.env.PORT || 8471;
const TYPE = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript' };

const server = createServer(async (req, res) => {
  const send = (code, type, body) =>
    res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' }).end(body);
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (path === '/export') return send(200, TYPE['.html'], await (await import('./build.mjs')).bundle());
    const file = resolve(ROOT, '.' + (path === '/' ? '/index.html' : path)),
      type = TYPE[extname(file)];
    if (!file.startsWith(ROOT + sep) || !type) return send(404, 'text/plain', 'Not found');
    send(200, type, await readFile(file));
  } catch (e) {
    if (e.code === 'ENOENT') send(404, 'text/plain', 'Not found');
    else {
      console.error(e);
      send(500, 'text/plain', String(e.message));
    }
  }
});
server.on('error', e => {
  console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} is busy. Is the game already running?` : e);
  process.exit(1);
});
server.listen(PORT, '127.0.0.1', () =>
  console.log(`Game         http://localhost:${PORT}/\nBalance lab  http://localhost:${PORT}/lab.html`),
);
