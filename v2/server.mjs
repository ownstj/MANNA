import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFile } from 'node:fs/promises';
import { parseMenu } from './menu.mjs';

const run = promisify(execFile);
const maxBytes = 6 * 1024 * 1024;
const files = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/style.css', ['style.css', 'text/css; charset=utf-8']],
]);
let activeScans = 0;

function send(response, status, data) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(data));
}

createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  if (request.method === 'GET' && files.has(path)) {
    const [file, type] = files.get(path);
    response.writeHead(200, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff' });
    response.end(await readFile(new URL('./public/' + file, import.meta.url)));
    return;
  }
  if (request.method !== 'POST' || path !== '/api/scan') {
    return send(response, 404, { error: 'Page not found.' });
  }
  if (Number(request.headers['content-length']) > maxBytes) {
    return send(response, 413, { error: 'Choose a photo under 6 MB.' });
  }
  if (activeScans >= 2) {
    return send(response, 503, { error: 'The scanner is busy. Try again in a moment.' });
  }

  activeScans++;
  try {
    let size = 0;
    const chunks = [];
    for await (const chunk of request.iterator({ destroyOnReturn: false })) {
      size += chunk.length;
      if (size > maxBytes) {
        response.setHeader('Connection', 'close');
        return send(response, 413, { error: 'Choose a photo under 6 MB.' });
      }
      chunks.push(chunk);
    }
    const image = Buffer.concat(chunks);
    const jpeg = image[0] === 255 && image[1] === 216 && image[2] === 255;
    const png = image.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    if (!jpeg && !png) {
      return send(response, 415, { error: 'Choose a JPEG or PNG photo.' });
    }

    const process = run('tesseract', ['stdin', 'stdout', '-l', 'kor+eng', '--psm', '11', '-c', 'tessedit_create_tsv=1'], {
      timeout: 25000, maxBuffer: 1024 * 1024,
    });
    process.child.stdin.on('error', () => {});
    process.child.stdin.end(image);
    const { stdout } = await process;
    return send(response, 200, parseMenu(stdout));
  } catch (error) {
    console.error('Menu scan failed', error.code ?? error.name);
    return send(response, 502, { error: 'The scanner couldn’t read this photo. Check the scanner setup or try another photo.' });
  } finally {
    activeScans--;
  }
}).listen(Number(process.env.PORT ?? 3000), process.env.HOST ?? '127.0.0.1', () => {
  console.log('MANNA v2 is ready.');
});
