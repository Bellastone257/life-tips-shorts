// Prints the id of the oldest lesson not yet in posted.json. Exits 1 if none.
import fs from 'node:fs';
const posted = fs.existsSync('posted.json') ? JSON.parse(fs.readFileSync('posted.json', 'utf8')) : [];
const done = new Set(posted.map((p) => p.id));
const next = fs.readdirSync('lessons').filter((f) => f.endsWith('.json')).sort()
  .map((f) => f.replace('.json', '')).find((id) => !done.has(id));
if (!next) { console.error('No new lesson'); process.exit(1); }
console.log(next);
