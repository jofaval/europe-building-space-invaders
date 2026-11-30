import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// Keep a double-clickable edition for players without Node or a web server.
const dir = resolve('dist');
let html = await readFile(resolve(dir, 'index.html'), 'utf8');
const jsTag = html.match(/<script\b[^>]*type="module"[^>]*src="([^"]+)"[^>]*><\/script>/);
const cssTag = html.match(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/);
if (!jsTag || !cssTag) throw new Error('No se encontraron los recursos compilados en dist/index.html');
const [js, stylesheet, favicon] = await Promise.all([
  readFile(resolve(dir, jsTag[1]), 'utf8'),
  readFile(resolve(dir, cssTag[1]), 'utf8'),
  readFile(resolve(dir, 'favicon.svg'), 'utf8')
]);
let css = stylesheet;
for (const name of ['Jersey10-Regular','SpaceGrotesk']) {
  const font = await readFile(resolve(dir, `fonts/${name}.ttf`));
  const pattern = new RegExp(`url\\(["']?[^)]*?${name}\\.ttf["']?\\)`, 'g');
  if (!pattern.test(css)) throw new Error(`No se encontró la tipografía ${name} en el CSS`);
  css = css.replace(pattern, () => `url("data:font/ttf;base64,${font.toString('base64')}")`);
}
const licenses = await Promise.all(['Jersey10','SpaceGrotesk'].map(name =>
  readFile(resolve(dir, `fonts/${name}-OFL.txt`), 'utf8')));
html = html
  .replace(jsTag[0], () => `<script type="module">${js.replace(/<\/script/gi,'<\\/script')}</script>`)
  .replace(cssTag[0], () => `<style>${css}</style>`)
  .replace(/<link\b[^>]*rel="preload"[^>]*>/g, '')
  .replace(/<link\b[^>]*rel="icon"[^>]*>/, () => `<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(favicon)}">`)
  .replace('</body>', () => `<script type="text/plain" id="font-licenses">${licenses.join('\n\n')}</script>\n</body>`);
await writeFile('jugar.html', html);
console.log(`Edición sin conexión: jugar.html (${Math.round(Buffer.byteLength(html) / 1024)} KiB)`);
