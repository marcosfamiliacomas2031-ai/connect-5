// Servidor estático mínimo para servir el juego durante las pruebas E2E.
// Playwright lo arranca vía la opción `webServer` de playwright.config.js.
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');           // raíz del proyecto (donde vive connect5.html)
const PORT = process.env.E2E_PORT || 8765;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };

http
  .createServer((req, res) => {
    const url = decodeURIComponent(req.url.split('?')[0]);
    const file = path.join(ROOT, url === '/' ? 'connect5.html' : url);
    if (!file.startsWith(ROOT)) {
      res.writeHead(403);
      return res.end('403');
    }
    fs.readFile(file, (err, data) => {
      if (err) {
        res.writeHead(404);
        return res.end('404');
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
      res.end(data);
    });
  })
  .listen(PORT, () => console.log(`[e2e] servidor estático en http://localhost:${PORT}`));
