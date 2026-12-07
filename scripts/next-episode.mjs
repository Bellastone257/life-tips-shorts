// Prints the id of the next episode not yet in posted.json (oldest first).
import fs from 'node:fs';
const posted = fs.existsSync('posted.json') ? JSON.parse(fs.readFileSync('posted.json', 'utf8')) : [];
const done = new Set(posted.map((p) => p.id));
const next = fs.readdirSync('episodes').filter((f) => f.endsWith('.json')).sort()
  .map((f) => f.replace('.json', '')).find((id) => !done.has(id));
if (!next) { console.error('QUEUE EMPTY: add more episodes/*.json'); process.exit(1); }
console.log(next);
