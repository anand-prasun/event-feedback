/* Makes the website from events.json: one page per event in dist/<link>/, and the home event at the top address as well.
     node build.mjs [settings file] [output folder]
   Stops with a plain message if a setting is wrong, so a mistake never replaces the live pages. */
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync } from 'node:fs';

const [, , SETTINGS = 'events.json', OUT = 'dist'] = process.argv;
const GROUND = { green: '#0a1a16', maroon: '#1c0306', blue: '#0a121f' };
const TYPES = ['rating', 'short', 'paragraph', 'yesno'];
const problems = [];
const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function stop() {
  for (const p of problems) console.error(process.env.GITHUB_ACTIONS ? `::error file=events.json::${p}` : `✗ ${p}`);
  process.exit(1);
}

/* the pre-filled link: question 1 answered with 1, question 2 with 2, and so on, so each entry number names its question */
function readForm(event, questions) {
  let url;
  try {
    url = new URL(event.googleForm);
  } catch {
    problems.push(`"${event.link}": googleForm is missing or is not a link`);
    return;
  }
  if (url.origin !== 'https://docs.google.com' || !/^\/forms\/.+\/viewform$/.test(url.pathname)) {
    problems.push(`"${event.link}": googleForm must be the full pre-filled link (https://docs.google.com/forms/…/viewform?…), not a short or edit link`);
    return;
  }
  const entries = [...url.searchParams].filter(([k]) => /^entry\.\d+$/.test(k));
  questions.forEach((q, i) => {
    const found = entries.filter(([, v]) => v.trim() === String(i + 1));
    if (found.length !== 1) problems.push(`"${event.link}": question ${i + 1} must be answered with "${i + 1}" in the pre-filled link (found ${found.length} times)`);
    else q.key = found[0][0];
  });
  if (entries.length !== questions.length) problems.push(`"${event.link}": the Google Form link has ${entries.length} answers, but the event has ${questions.length} questions`);
  return url.origin + url.pathname.replace(/viewform$/, 'formResponse');
}

/* a form that is closed or asks people to sign in would lose answers silently: say so while publishing */
async function reach(event) {
  try {
    const r = await fetch(event.googleForm, { signal: AbortSignal.timeout(10000) });
    if (r.ok && new URL(r.url).pathname.endsWith('/viewform')) return;
    console.warn(`::warning file=events.json::"${event.link}": the Google Form is closed or asks people to sign in. Answers will not be saved.`);
  } catch {
    console.warn(`::warning file=events.json::"${event.link}": the Google Form could not be checked`);
  }
}

let settings;
try {
  settings = JSON.parse(readFileSync(SETTINGS, 'utf8'));
} catch (e) {
  problems.push(`events.json cannot be read, usually a missing or extra comma or quote: ${e.message}`);
  stop();
}

const seen = new Set(), pages = [], page = readFileSync('site/page.html', 'utf8');
for (const event of settings.events || []) {
  const { link, name, colour = 'green' } = event;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(link || '')) problems.push(`link "${link}" may only have small letters, numbers and single hyphens`);
  if (['css', 'js', 'img', 'fonts'].includes(link)) problems.push(`link "${link}" is used by the site itself; choose another`);
  if (seen.has(link)) problems.push(`link "${link}" is used twice`);
  seen.add(link);
  if (!name) problems.push(`"${link}" has no name`);
  if (!GROUND[colour]) problems.push(`"${link}": colour must be green, maroon or blue`);

  if (event.showPage) {
    if (!/^https:\/\//.test(event.showPage)) problems.push(`"${link}": showPage must start with https://`);
    pages.push({ link, make: () => frame(event) });
    continue;
  }
  const questions = (event.questions || settings.questions || []).map((q) => ({ ...q, text: String(q.text || '').replaceAll('{event}', name) }));
  if (!questions.length) problems.push(`"${link}" has no questions`);
  questions.forEach((q, i) => {
    if (!TYPES.includes(q.type)) problems.push(`"${link}": question ${i + 1} has type "${q.type}"; use ${TYPES.join(', ')}`);
    if (!q.text || !q.short) problems.push(`"${link}": question ${i + 1} needs both text and short`);
  });
  const form = readForm(event, questions);
  if (form) await reach(event);
  const data = JSON.stringify({ form, questions }).replace(/</g, '\\u003c');
  const fill = { theme: colour, ground: GROUND[colour], title: esc(`${name} · WIQ feedback`), event: data };
  pages.push({ link, make: (root) => page.replace(/\{\{(\w+)\}\}/g, (_, k) => (k === 'root' ? root : fill[k])) });
}
if (!seen.has(settings.home)) problems.push(`home is "${settings.home}", which is not the link of any event`);
if (problems.length) stop();

/* an event whose form lives at another address, shown full screen */
function frame({ name, colour = 'green', showPage }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(name)} · WIQ feedback</title>
<meta name="theme-color" content="${GROUND[colour]}">
<meta name="robots" content="noindex">
<link rel="icon" href="/img/favicon.svg" type="image/svg+xml">
<style>html, body { margin: 0; height: 100%; overflow: hidden; background: ${GROUND[colour]}; } iframe { position: fixed; inset: 0; width: 100%; height: 100%; border: 0; }</style>
</head>
<body><iframe src="${esc(showPage)}" title="WIQ feedback form"></iframe></body>
</html>
`;
}

rmSync(OUT, { recursive: true, force: true });
for (const d of ['css', 'js', 'img', 'fonts']) cpSync(`site/${d}`, `${OUT}/${d}`, { recursive: true });
for (const { link, make } of pages) {
  mkdirSync(`${OUT}/${link}`, { recursive: true });
  writeFileSync(`${OUT}/${link}/index.html`, make('../'));
  if (link === settings.home) writeFileSync(`${OUT}/index.html`, make('./'));
  console.log(`✓ /${link}${link === settings.home ? '  (also the home page)' : ''}`);
}
