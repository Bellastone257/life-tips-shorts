// Renders every ad variant in campaigns/<slug>/ads.json -> out/campaigns/<slug>/<id>.mp4 + <id>.txt (post caption)
// Usage: node scripts/campaign/render-ads.mjs superstore [id]
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';

const [slug = 'superstore', only] = process.argv.slice(2);
const ads = JSON.parse(fs.readFileSync(`campaigns/${slug}/ads.json`, 'utf8'));
const comp = {superstore: 'SuperstoreAd', life: 'Montage'}[slug] ?? 'Edit';
const tags = {superstore: '#ad #smallbusiness #onlinestore #sellonline #whatsappbusiness'}[slug];
const dir = `out/campaigns/${slug}`;
fs.mkdirSync(dir, {recursive: true});
for (const ad of ads.filter((a) => !only || a.id === only)) {
  fs.writeFileSync(`${dir}/${ad.id}.props.json`, JSON.stringify(ad));
  const a = ['remotion', 'render', 'src/index.ts', comp, `${dir}/${ad.id}.mp4`, `--props=${dir}/${ad.id}.props.json`, '--log=error'];
  if (process.env.BROWSER_EXECUTABLE) a.push(`--browser-executable=${process.env.BROWSER_EXECUTABLE}`);
  execFileSync('npx', a, {stdio: 'inherit'});
  fs.writeFileSync(`${dir}/${ad.id}.txt`, tags ? `#ad ${ad.caption}\n\n${tags.replace('#ad ', '')}\n` : `${ad.caption}\n`);
  console.log(`✓ ${dir}/${ad.id}.mp4`);
}
