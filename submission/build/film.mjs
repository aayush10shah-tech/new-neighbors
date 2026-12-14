// Records the demo against the live site: app footage timed to work/timeline.json, title cards drawn in the page.
// Frames come from Chrome's screencast: writes work/frames/*.jpg, work/frames.txt (ffmpeg concat list) and ../screenshots/*.png.
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
const base = process.env.BASE ?? 'https://aayush10shah-tech.github.io/new-neighbors/';
const tl = JSON.parse(readFileSync('work/timeline.json', 'utf8'));
const S = Object.fromEntries(tl.scenes.map((s) => [s.scene, s]));
const W = 1600, H = 900;
rmSync('work/frames', { recursive: true, force: true }); mkdirSync('work/frames', { recursive: true }); mkdirSync('../screenshots', { recursive: true });

const b = await chromium.launch({ channel: 'chrome' });
const c = await b.newContext({ viewport: { width: W, height: H }, colorScheme: 'light' });
const p = await c.newPage();
const cdp = await c.newCDPSession(p);
const frames = [];
cdp.on('Page.screencastFrame', (f) => {
  const file = `frames/${String(frames.length).padStart(5, '0')}.jpg`;
  writeFileSync(`work/${file}`, Buffer.from(f.data, 'base64')); frames.push([f.metadata.timestamp, file]);
  cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
});
p.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
await p.goto(base); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForSelector('.score'); await p.waitForTimeout(600);
await p.addStyleTag({ content: `
  html { scroll-behavior: smooth; }
  .hl { outline: 4px solid #c0392b !important; outline-offset: 3px; }
  #card { position: fixed; inset: 0; z-index: 9; background: #f7f4ea; color: #1f2a44; font-family: Charter, Cambria, Georgia, serif; display: flex; flex-direction: column; }
  #card .top { border-bottom: 3px solid #1f2a44; font: 600 30px 'Segoe UI', sans-serif; letter-spacing: .12em; text-transform: uppercase; padding: 26px 72px 14px; }
  #card .body { flex: 1; padding: 40px 72px; display: flex; flex-direction: column; justify-content: center; gap: 26px; }
  #card h1 { margin: 0; font-size: 140px; line-height: .95; font-weight: 700; }
  #card .sub { font-size: 48px; color: #6b6a63; max-width: 1300px; }
  #card .row { display: flex; gap: 28px; align-items: baseline; font-size: 46px; border-bottom: 1px solid #c9c2ad; padding-bottom: 14px; opacity: 0; transition: opacity .4s; }
  #card .row.on { opacity: 1; }
  #card .row b { color: #c0392b; min-width: 50px; }
  #card .foot { font: 26px 'Segoe UI', sans-serif; padding: 0 72px 36px; color: #6b6a63; }` });

const card = (top, html, foot = '') => p.evaluate(([t, h, f]) => {
  document.getElementById('card')?.remove();
  const d = document.createElement('div'); d.id = 'card';
  d.innerHTML = `<div class="top">${t}</div><div class="body">${h}</div><div class="foot">${f}</div>`; document.body.append(d);
}, [top, html, foot]);
const noCard = () => p.evaluate(() => document.getElementById('card')?.remove());
const reveal = (i) => p.evaluate((k) => document.querySelectorAll('#card .row')[k]?.classList.add('on'), i);
const hl = (sel) => p.evaluate((q) => { document.querySelectorAll('.hl').forEach((e) => e.classList.remove('hl')); if (q) document.querySelectorAll(q).forEach((e) => e.classList.add('hl')); }, sel);
const rows = (items) => items.map(([n, t]) => `<div class="row"><b>${n}</b><span>${t}</span></div>`).join('');
const shot = (name) => p.screenshot({ path: `../screenshots/${name}.png` });
const scrollTo = (sel) => p.evaluate((q) => document.querySelector(q)?.scrollIntoView({ block: 'center' }), sel);

let t0 = 0;
const at = async (t) => { const w = t0 + t * 1000 - performance.now(); if (w > 0) await p.waitForTimeout(w); };
const line = (scene, i) => S[scene].lines[i].start;

await card('Syntax Hacks 2026', `<h1>New Neighbors</h1><div class="sub">A seating chart for every week, so everyone sits with someone new.</div>`, 'Aayush Shah');
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: W, maxHeight: H });
await p.waitForTimeout(400);
t0 = performance.now(); const wall0 = Date.now() / 1000;

await at(S.problem.start);
await card('The problem', rows([['1', 'Teachers reshuffle seats to mix the class.'], ['2', 'Random shuffles repeat pairs; some never meet.'], ['3', 'They ignore who must sit apart or up front.']]));
for (let i = 0; i < 3; i++) { await at(line('problem', i)); await reveal(i); }

await at(S.setup.start); await noCard();
await at(line('setup', 0)); await hl('.setup > label:nth-of-type(1), .nums');
await at(line('setup', 1)); await hl('.setup > label:nth-of-type(2), .setup > label:nth-of-type(3)'); await shot('01-setup');

await at(S.score.start); await hl('.score div:nth-child(1), .score div:nth-child(2)');
await at(line('score', 1)); await hl('.score .vs'); await shot('02-score');
await at(line('score', 1) + 3.2); await hl('.score div:nth-child(5)');

await at(S.weeks.start); await hl('.board');
// Show a week that has an "again" mark, if any.
const wk = await p.evaluate(async () => {
  const bs = [...document.querySelectorAll('.weeks button')];
  for (let i = bs.length - 1; i >= 0; i--) { bs[i].click(); await new Promise((r) => setTimeout(r, 80)); if (document.querySelector('.again')) return i; }
  bs[bs.length - 1].click(); return -1;
});
console.log('week with again:', wk);
await at(line('weeks', 1)); await hl(wk >= 0 ? '.kid:has(.again)' : '.weeks'); await shot('03-week');

await at(S.student.start); await hl(null);
await p.locator('.kid', { hasText: /^Maya/ }).click();
await p.waitForTimeout(200); await scrollTo('.person'); await p.waitForTimeout(500); await hl('.person'); await shot('04-student');
await at(line('student', 1)); await scrollTo('.grid'); await p.waitForTimeout(500); await hl('.grid svg'); await shot('05-grid');

await at(S.how.start);
await card('How it works', rows([
  ['1', 'Each week: balanced random deal, then simulated annealing over seat swaps.'],
  ['2', 'Then one pass over the whole term, so early weeks make room for later ones.'],
  ['3', 'Rule break ≫ repeat: keep-apart 10,000 · front row 5,000 · repeat 10·h²'],
  ['4', 'React · TypeScript · Vitest · runs in the browser, nothing uploaded'],
]));
for (let i = 0; i < 4; i++) { await at(line('how', i)); await reveal(i); }

await at(S.end.start); await noCard(); await hl(null); await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(400); await hl('.sheet .row-btns');
await at(line('end', 1));
await card('New Neighbors', `<h1>New Neighbors</h1><div class="sub">Free · no account · nothing uploaded</div>`,
  'aayush10shah-tech.github.io/new-neighbors &nbsp;·&nbsp; Made by Aayush Shah with the assistance of Claude Code');
await at(tl.duration + 0.6);
await cdp.send('Page.stopScreencast');
const end = wall0 + tl.duration + 0.6;
const keep = frames.filter((f, i) => i === frames.length - 1 || frames[i + 1][0] > wall0);
let list = '';
keep.forEach(([t, file], i) => { const a = Math.max(t, wall0), z = i + 1 < keep.length ? keep[i + 1][0] : end; if (z > a) list += `file '${file}'\nduration ${(z - a).toFixed(4)}\n`; });
list += `file '${keep[keep.length - 1][1]}'\n`;
writeFileSync('work/frames.txt', list);
console.log('frames', frames.length, 'kept', keep.length);
await c.close();

const m = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const mp = await m.newPage(); await mp.goto(base); await mp.waitForSelector('.score'); await mp.waitForTimeout(500);
await mp.evaluate(() => document.querySelector('.score')?.scrollIntoView()); await mp.waitForTimeout(300);
await mp.screenshot({ path: '../screenshots/06-phone.png' });
await b.close();
