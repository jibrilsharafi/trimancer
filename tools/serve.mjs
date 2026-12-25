// Local server for the game and the balance lab. Reachable from this computer only,
// or from every device on the same Wi-Fi with --lan.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url)).replace(/[\\/]$/, ''),
  PORT = +process.env.PORT || 8471,
  LAN = process.argv.includes('--lan');
const TYPE = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png' };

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
server.listen(PORT, LAN ? '0.0.0.0' : '127.0.0.1', () => {
  console.log(`Game         http://localhost:${PORT}/\nBalance lab  http://localhost:${PORT}/lab.html`);
  if (LAN)
    for (const a of Object.values(networkInterfaces()).flat())
      if (a.family === 'IPv4' && !a.internal) console.log(`Same Wi-Fi   http://${a.address}:${PORT}/`);
});
