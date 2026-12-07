// Usage: node scripts/campaign/render.mjs samsung-galaxy-foldable [clipId ...]
// Renders every clip × N hook variants to out/<campaign>/, each with a ready-to-paste caption, and checks the campaign rules.
import fs from 'node:fs';
import path from 'node:path';
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';
import {config, dirs, readJSON, wordsFile} from './lib.mjs';

const [campaign, ...only] = process.argv.slice(2);
const d = dirs(campaign);
const c = config(campaign);
fs.mkdirSync(d.out, {recursive: true});

// Footage must sit in public/ for Remotion to read it.
const pub = path.join('public', '_footage', campaign);
fs.rmSync(pub, {recursive: true, force: true});
fs.cpSync(d.footage, pub, {recursive: true});

const clips = fs
  .readdirSync(d.clips)
  .filter((f) => f.endsWith('.json'))
  .map((f) => readJSON(path.join(d.clips, f)))
  .filter((x) => !only.length || only.includes(x.id));
if (!clips.length) throw new Error('No clips. Add footage and run plan.mjs first.');

const banned = new RegExp(`\\b(${c.bannedWords.join('|')})\\b`, 'i');
const required = [c.requiredCaptionText, ...c.requiredHashtags].join(' ');
const tags = c.extraHashtags.join(' ');

const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const browserExecutable = process.env.BROWSER_EXECUTABLE || null;
const rows = [];
let n = 0;

for (const clip of clips) {
  const allWords = readJSON(wordsFile(d.footage, clip.source), []);
  const words = allWords
    .filter((w) => w.startMs >= clip.startSec * 1000 && w.endMs <= clip.endSec * 1000)
    .map((w) => ({text: w.text, startMs: w.startMs - clip.startSec * 1000, endMs: w.endMs - clip.startSec * 1000}));
  const len = clip.endSec - clip.startSec;
  const problems = [];
  if (len < c.minSeconds) problems.push(`only ${len.toFixed(1)}s (minimum ${c.minSeconds}s)`);
  if (words.some((w) => banned.test(w.text))) problems.push('a banned word is SPOKEN in this footage');

  const hooks = clip.hooks ?? Array.from({length: c.variantsPerClip}, (_, k) => c.hooks[(n + k) % c.hooks.length]);
  hooks.forEach((hook, k) => {
    const caption = `${clip.captions?.[k] ?? c.captionTemplates[(n + k) % c.captionTemplates.length]}`.replace('{required}', required) + ` ${tags}`;
    const p = [...problems];
    if (banned.test(hook) || banned.test(caption)) p.push('banned word in hook/caption');
    if (!caption.includes(c.requiredCaptionText) || !c.requiredHashtags.every((h) => caption.includes(h))) p.push('caption missing required text');
    rows.push({id: `${clip.id}-v${k + 1}`, clip, hook, caption, words, problems: p});
  });
  n += hooks.length;
}

for (const r of rows) {
  if (r.problems.length) {
    console.log(`SKIP ${r.id}: ${r.problems.join('; ')}`);
    continue;
  }
  const inputProps = {
    src: `_footage/${campaign}/${r.clip.source}`,
    startSec: r.clip.startSec,
    endSec: r.clip.endSec,
    hook: r.hook,
    words: r.words,
    accent: c.accent,
    fit: r.clip.fit ?? 'blur',
    hookSeconds: r.clip.hookSeconds ?? 3,
  };
  const composition = await selectComposition({serveUrl, id: 'Clip', inputProps, browserExecutable});
  const file = path.join(d.out, `${r.id}.mp4`);
  await renderMedia({serveUrl, composition, codec: 'h264', outputLocation: file, inputProps, browserExecutable, crf: 18});
  fs.writeFileSync(path.join(d.out, `${r.id}.txt`), r.caption + '\n');
  console.log(`rendered ${file}`);
}

const ok = rows.filter((r) => !r.problems.length);
fs.writeFileSync(
  path.join(d.out, 'POSTING.md'),
  `# ${c.name}: ${ok.length} videos ready\n\n` +
    `Rules: ${c.rules.map((x) => `\n- ${x}`).join('')}\n\n` +
    `Post each video on TikTok or Instagram with its caption (copy the whole .txt), then press **Submit clip** on Content Rewards with the post link.\n\n` +
    `| Video | Hook | Caption |\n|---|---|---|\n` +
    ok.map((r) => `| ${r.id}.mp4 | ${r.hook} | ${r.caption.replace(/\|/g, '/')} |`).join('\n') +
    (rows.length > ok.length ? `\n\n## Skipped\n` + rows.filter((r) => r.problems.length).map((r) => `- ${r.id}: ${r.problems.join('; ')}`).join('\n') : '') +
    '\n',
);
console.log(`Done: ${ok.length} rendered, ${rows.length - ok.length} skipped. See ${d.out}/POSTING.md`);
