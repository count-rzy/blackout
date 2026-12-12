import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
export const defaultPort = 5173;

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
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', resolve);
  });
  return {
    url: 'http://127.0.0.1:' + server.address().port,
    close: () => new Promise(resolve => server.close(resolve)),
  };
}

if (import.meta.main) {
  const port = Number(process.argv[2] ?? defaultPort);
  try {
    const server = await serve(port);
    console.log(server.url + '/');
  } catch (error) {
    console.error(error.code === 'EADDRINUSE' ? 'Port ' + port + ' is already in use.' : error.message);
    process.exitCode = 1;
  }
}
