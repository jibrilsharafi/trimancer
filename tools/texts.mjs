// Collects every text that the game passes to t(), and the texts of index.html.
// node tools/texts.mjs       lists what each language is missing
// node tools/texts.mjs all   prints all the texts as JSON
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { TEXTS } from '../js/core/lang.js';
import * as SIM from '../js/sim/index.js';

const ROOT = new URL('../', import.meta.url);
const QUOTED = /'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"/g;
const plain = s => s.replace(/\\u\{?([0-9a-f]{4,6})\}?/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/\\(.)/g, '$1');

/** The strings of the first argument of every t( in the code: t('a'), t(x ? 'a' : 'b'). */
export function textsOf(code) {
  const found = [];
  for (const { index } of code.matchAll(/(?<![\w.$])t\(/g)) {
    let i = index + 2,
      depth = 0,
      start = i;
    for (; i < code.length; i++) {
      const c = code[i];
      if (c === "'" || c === '"' || c === '`') {
        for (i++; code[i] !== c && i < code.length; i++) if (code[i] === '\\') i++;
      } else if ('([{'.includes(c)) depth++;
      else if (')]}'.includes(c) && depth-- === 0) break;
      else if (c === ',' && !depth) break;
    }
    const first = code.slice(start, i),
      // What is compared is not shown: t(kind === 'x' ? 'a' : 'b')
      shown = first.replace(/[=!]==?\s*('[^']*'|"[^"]*")/g, '').replace(/\[\s*('[^']*'|"[^"]*")\s*\]/g, '');
    for (const [, a, b] of shown.matchAll(QUOTED)) found.push(plain(a ?? b));
  }
  return found;
}

const unescape = s => s.replace(/&nbsp;/g, '\u00a0').replace(/&middot;/g, '·').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
/** Whole pieces of text between tags, and what a screen reader says. */
export function textsOfPage(html) {
  const body = html
    .slice(html.indexOf('<body'))
    .replace(/<!--[\s\S]*?-->|<(script|style|svg)[\s\S]*?<\/\1>/g, '<>');
  return [...body.matchAll(/>([^<]+)</g), ...body.matchAll(/(?:aria-label|placeholder|title)="([^"]+)"/g)]
    .map(m => unescape(m[1]).trim())
    .filter(s => /[a-z]{2}/i.test(s));
}
// Names that are the same everywhere
const NAMES = ['Wizard Rage', 'Wizard', 'Jibril Sharafi', 'LUPO'];

export async function allTexts() {
  const files = (await readdir(new URL('js/', ROOT), { recursive: true })).filter(f => f.endsWith('.js') && !/^(sim|lab|lang)[\\/]/.test(f));
  const code = await Promise.all(files.map(f => readFile(new URL(`js/${f.replaceAll('\\', '/')}`, ROOT), 'utf8')));
  const page = await readFile(new URL('index.html', ROOT), 'utf8');
  return [
    ...new Set([
      ...textsOfPage(page),
      ...code.flatMap(textsOf),
      ...Object.values(SIM.NAMES),
      ...Object.values(SIM.ULT),
      ...SIM.ARENA.filter(a => !a.duel).map(a => a.name),
    ]),
  ].filter(s => !NAMES.includes(s));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const all = await allTexts();
  if (process.argv[2] === 'all') console.log(JSON.stringify(all, null, 1));
  else
    for (const [l, texts] of Object.entries(TEXTS)) {
      if (l === 'en') continue;
      const missing = all.filter(k => !Object.hasOwn(texts, k)),
        extra = Object.keys(texts).filter(k => !all.includes(k));
      console.log(`${l}: ${all.length - missing.length} of ${all.length}`, JSON.stringify({ missing, extra }, null, 1));
    }
}
