import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
export const defaultPort = 5173;

export async function serve(port = 0) {
  const server = createServer(async (req, res) => {
    const name = req.url === '/' ? 'index.html' : req.url.slice(1);
    const types = { html: 'text/html', js: 'text/javascript', css: 'text/css' };
    const asset = /^below\/assets\/(?:low\/)?(?:textures\/)?\w+\.(jpg|glb|hdr)$/.exec(name);
    if (asset || /^(index\.html|below\.html|style\.css|(?:src|vendor|below)\/[\w.]+\.js)$/.test(name)) {
      try {
        const file = await readFile(new URL('../' + name, import.meta.url));
        const mime = {jpg:'image/jpeg', glb:'model/gltf-binary', hdr:'image/vnd.radiance'};
        res.writeHead(200, { 'Content-Type': asset ? mime[asset[1]] : types[name.split('.').pop()], 'Cache-Control': 'no-store' });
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
