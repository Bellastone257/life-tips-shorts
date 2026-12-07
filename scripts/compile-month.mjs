// Builds last month's long video from every lesson posted that month.
// Usage: node scripts/compile-month.mjs [YYYY-MM]   -> out/compilation-YYYY-MM.mp4 + out/compilation.json
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';

const now = new Date();
const prev = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
const month = process.argv[2] || prev.toISOString().slice(0, 7);
const ids = fs.readdirSync('lessons').filter((f) => f.startsWith(month) && f.endsWith('.json')).sort();
if (ids.length < 8) { console.error(`Only ${ids.length} lessons in ${month}; need 8+. Skipping.`); process.exit(0); }
const lessons = ids.map((f) => JSON.parse(fs.readFileSync(`lessons/${f}`, 'utf8')));

const monthName = new Date(`${month}-01T00:00:00Z`).toLocaleString('en', {month: 'long', timeZone: 'UTC'});
const title = `${lessons.length} Psychology Tricks That Change How You Think`;
const ytTitle = `${title} (${monthName} Quiz Compilation) 🧠`.slice(0, 100);

// Chapters (same timing as src/Compilation.tsx: intro 5s, 2.5s card before each lesson)
const FPS = 30;
const frames = (l) => l.beats.reduce((n, b) => n + Math.round((b.type === 'countdown' ? 3 : b.seconds) * FPS), 0);
const short = (l) => l.title.replace(/#\S+/g, '').replace(/\p{Extended_Pictographic}|️/gu, '').replace(/\s+/g, ' ').trim();
const ts = (f) => { const s = Math.floor(f / FPS); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
let t = 5 * FPS;
const chapters = ['0:00 Intro'];
lessons.forEach((l, i) => { chapters.push(`${ts(t)} #${i + 1} ${short(l)}`); t += Math.round(2.5 * FPS) + frames(l); });
chapters.push(`${ts(t)} How many did you get right?`);

const urls = [...new Set(lessons.flatMap((l) => (l.sources || []).map((s) => s.url)))];
let description = `${lessons.length} science-backed psychology quizzes in one video. Pause and guess before each answer, then comment your score! 👇\n\n${chapters.join('\n')}\n\nSources:\n${urls.map((u) => '• ' + u).join('\n')}\n\nGeneral education, not medical advice.\n#psychology #selfimprovement #mentalhealth #quiz`;
if (description.length > 4500) description = description.slice(0, 4500) + '…';

fs.mkdirSync('out', {recursive: true});
fs.writeFileSync('out/compilation-props.json', JSON.stringify({title, lessons}));
const args = ['remotion', 'render', 'src/index.ts', 'Compilation', `out/compilation-${month}.mp4`, '--props=out/compilation-props.json', '--crf=24', '--log=error'];
if (process.env.BROWSER_EXECUTABLE) args.push(`--browser-executable=${process.env.BROWSER_EXECUTABLE}`);
execFileSync('npx', args, {stdio: 'inherit'});
fs.writeFileSync('out/compilation.json', JSON.stringify({month, file: `compilation-${month}.mp4`, title: ytTitle, description}, null, 2));
console.log(`rendered out/compilation-${month}.mp4 (${lessons.length} lessons)`);
