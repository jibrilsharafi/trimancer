// Packs the whole game into one HTML file that works offline with a double click.
import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { VERSION } from '../js/core/version.js';

const ROOT = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, ROOT), 'utf8');
const FONTS = [
  ['Alegreya Sans', 'alegreya-sans', [500, 700, 800]],
  ['Grenze Gotisch', 'grenze-gotisch', [700, 800]],
];

async function fonts() {
  const faces = FONTS.flatMap(([family, id, weights]) =>
    weights.map(async weight => {
      const file = new URL(`node_modules/@fontsource/${id}/files/${id}-latin-${weight}-normal.woff2`, ROOT),
        data = (await readFile(file)).toString('base64');
      return `@font-face{font-family:"${family}";font-weight:${weight};font-display:swap;src:url(data:font/woff2;base64,${data}) format("woff2")}`;
    }),
  );
  return (await Promise.all(faces)).join('\n');
}
const dataUrl = async (type, path) => `data:${type};base64,${(await readFile(new URL(path, ROOT))).toString('base64')}`;
const inline = code => `<script>\n${code.replace(/<\/script/gi, '<\\/script')}\n</script>`;

/** Puts the pictures of a style sheet inside it. */
async function pictures(css) {
  for (const [link, path] of css.matchAll(/url\('\.\.\/(img\/[^']+\.webp)'\)/g)) {
    const data = (await readFile(new URL(path, ROOT))).toString('base64');
    css = css.replace(link, () => `url(data:image/webp;base64,${data})`);
  }
  return css;
}

/** Returns the standalone page as text. */
export async function bundle() {
  let page = await read('index.html');
  // Replaces exactly one match, so a change in index.html can never be dropped in silence
  const swap = (pattern, text) => {
    const found = page.match(new RegExp(pattern, 'g')) || [];
    if (found.length !== 1) throw Error(`Expected one ${pattern} in index.html, found ${found.length}`);
    page = page.replace(pattern, () => text);
  };
  const js = await build({
    entryPoints: [fileURLToPath(new URL('js/main.js', ROOT))],
    bundle: true,
    minify: true,
    format: 'iife',
    target: 'es2020',
    charset: 'utf8',
    write: false,
  });
  const sheets = [...page.matchAll(/<link rel="stylesheet" href="(css\/[^"]+)">\n/g)],
    css = await Promise.all(sheets.map(async m => pictures(await read(m[1]))));
  sheets.slice(1).forEach(m => (page = page.replace(m[0], '')));
  swap(/<link rel="stylesheet" href="css\/[^"]+">/, `<style>\n${await fonts()}\n${css.join('\n')}</style>`);
  swap(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>\n/, '');
  swap(/img\/icon\.svg/, await dataUrl('image/svg+xml', 'img/icon.svg'));
  swap(/img\/icon-180\.png/, await dataUrl('image/png', 'img/icon-180.png'));
  swap(/<script src="https:[^"]*three[^"]*"><\/script>/, inline(await read('node_modules/three/build/three.min.js')));
  swap(/<script src="https:[^"]*peerjs[^"]*"><\/script>/, inline(await read('node_modules/peerjs/dist/peerjs.min.js')));
  swap(/<script type="module" src="js\/main\.js"><\/script>/, inline(js.outputFiles[0].text));
  return page;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const page = await bundle();
  await mkdir(new URL('dist/', ROOT), { recursive: true });
  await writeFile(new URL('dist/wizard-rage.html', ROOT), page);
  // The page online reads this to know when a newer one is out
  await writeFile(new URL('dist/version.json', ROOT), JSON.stringify({ version: VERSION }));
  console.log(`dist/wizard-rage.html, ${Math.round(Buffer.byteLength(page) / 1024)} KB`);
}
