import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

export async function serve(port = 0) {
  const server = createServer(async (req, res) => {
    const name = req.url === '/' ? 'index.html' : req.url.slice(1);
    const types = { html: 'text/html', js: 'text/javascript', css: 'text/css' };
    if (/^(index\.html|style\.css|(?:src|vendor)\/[\w.]+\.js)$/.test(name)) {
      try {
        const file = await readFile(new URL('../' + name, import.meta.url));
        res.writeHead(200, { 'Content-Type': types[name.split('.').pop()], 'Cache-Control': 'no-store' });
        return res.end(file);
      } catch { /* fall through */ }
    }
    res.writeHead(404).end();
  });
  await new Promise(resolve => server.listen(port, '127.0.0.1', resolve));
  return { url: 'http://127.0.0.1:' + server.address().port, close: () => server.close() };
}

if (resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  console.log((await serve(Number(process.argv[2]) || 5174)).url);
