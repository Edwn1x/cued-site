// Reads a page the way a browser assembles it: the site's own shared files (css/…, js/… — the sign-up
// card lives in css/signup.css + js/signup.js since 2026-12-11) are inlined where the page links them, so
// jsdom runs the same code without a server. Third-party tags (fonts, the Umami tracker) are left alone:
// jsdom never fetches them.
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');

export function loadPage(name) {
  let html = read(name);
  html = html.replace(/<link rel="stylesheet" href="((?:css)\/[\w./-]+\.css)">/g, (_m, href) => `<style>\n${read(href)}\n</style>`);
  html = html.replace(/<script src="((?:js)\/[\w./-]+\.js)"><\/script>/g,
    (_m, src) => `<script>\n${read(src).replace(/<\/script/gi, '<\\/script')}\n</script>`);
  return html;
}
