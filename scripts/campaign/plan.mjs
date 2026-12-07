// Usage: node scripts/campaign/plan.mjs samsung-galaxy-foldable
// For every footage file without a plan, writes clips/<id>.json: one or more 15–45s segments, cut at pauses in speech.
// Clips you wrote or edited by hand are never overwritten.
import fs from 'node:fs';
import path from 'node:path';
import {config, dirs, listFootage, probe, readJSON, slug, wordsFile} from './lib.mjs';

const campaign = process.argv[2];
const d = dirs(campaign);
const c = config(campaign);
fs.mkdirSync(d.clips, {recursive: true});
const existing = fs.readdirSync(d.clips).filter((f) => f.endsWith('.json')).map((f) => readJSON(path.join(d.clips, f)));
const planned = new Set(existing.map((x) => x.source));
let made = 0;
const tooShort = [];

for (const rel of listFootage(d.footage)) {
  if (planned.has(rel)) continue;
  const info = probe(path.join(d.footage, rel));
  if (info.duration < c.minSeconds) {
    tooShort.push(`${rel} (${info.duration.toFixed(1)}s)`);
    continue;
  }
  const words = readJSON(wordsFile(d.footage, rel), []);
  // Pick cut points: start at 0, end near maxSeconds, at the biggest pause in speech if there is one.
  const segs = [];
  let start = 0;
  while (info.duration - start >= c.minSeconds) {
    let end = Math.min(info.duration, start + c.maxSeconds);
    if (end < info.duration) {
      const gaps = words
        .map((w, i) => ({at: (w.endMs + (words[i + 1]?.startMs ?? w.endMs)) / 2000, gap: (words[i + 1]?.startMs ?? 0) - w.endMs}))
        .filter((g) => g.at >= start + c.minSeconds && g.at <= end && g.gap > 150);
      if (gaps.length) end = gaps.sort((a, b) => b.gap - a.gap)[0].at;
      // Don't leave a leftover shorter than the minimum; just let this segment run to the end if it still fits.
      if (info.duration - end < c.minSeconds && info.duration - start <= c.maxSeconds + 10) end = info.duration;
    }
    segs.push([start, end]);
    start = end;
  }
  const vertical = info.height / info.width > 1.6;
  segs.forEach(([s, e], i) => {
    const id = slug(rel) + (segs.length > 1 ? `-p${i + 1}` : '');
    const clip = {id, source: rel, startSec: +s.toFixed(2), endSec: +e.toFixed(2), fit: vertical ? 'cover' : 'blur'};
    fs.writeFileSync(path.join(d.clips, `${id}.json`), JSON.stringify(clip, null, 2) + '\n');
    made++;
  });
}
console.log(`Planned ${made} new clip(s).`);
if (tooShort.length) console.log(`Skipped (under ${c.minSeconds}s, too short for the campaign):\n  ${tooShort.join('\n  ')}`);
