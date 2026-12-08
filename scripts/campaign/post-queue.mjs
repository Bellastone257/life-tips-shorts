// Posts every entry of campaigns/post-queue.json that isn't in campaigns/post-log.json yet, through Buffer.
// Entry: {"key": "life/01-boulangerie@instagram", "service": "instagram", "channel": "optional exact Buffer name",
//         "file": "posts/<name>.mp4" (or "video": a public URL), "caption": "...", "at": "optional ISO time"}
// Also writes campaigns/buffer-channels.json (which channels are connected). Env: BUFFER_API_KEY
import fs from 'node:fs';
const read = (p, d) => (fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : d);
const queue = read('campaigns/post-queue.json', []);
const log = read('campaigns/post-log.json', []);
const done = new Set(log.filter((l) => l.ok).map((l) => l.key));

async function gql(query, variables) {
  const res = await fetch('https://api.buffer.com', {
    method: 'POST',
    headers: {'Content-Type': 'application/json', Authorization: `Bearer ${process.env.BUFFER_API_KEY}`},
    body: JSON.stringify({query, variables}),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.errors) throw new Error(`Buffer API ${res.status}: ${JSON.stringify(json.errors ?? json).slice(0, 400)}`);
  return json.data;
}
const {account} = await gql('query { account { organizations { id } } }');
const channels = [];
for (const org of account.organizations) {
  const {channels: cs} = await gql('query($o: OrganizationId!) { channels(input: {organizationId: $o}) { id name service } }', {o: org.id});
  channels.push(...cs);
}
fs.writeFileSync('campaigns/buffer-channels.json', JSON.stringify(channels.map(({name, service}) => ({name, service})), null, 2) + '\n');

const meta = (e, service) => ({
  instagram: {instagram: {type: 'reel', shouldShareToFeed: true}},
  tiktok: {tiktok: {}},
  youtube: {youtube: {title: e.caption.split('\n')[0].replace(/#\S+/g, '').trim().slice(0, 95), categoryId: '29', madeForKids: false, privacy: 'public', type: 'short'}},
})[service];
const repo = process.env.GITHUB_REPOSITORY ?? 'Bellastone257/life-tips-shorts';
for (const e of queue.filter((q) => !done.has(q.key))) {
  if (e.file) e.video = `https://github.com/${repo}/releases/download/clips-ready/${e.file.split('/').pop()}`;
  const ch = channels.find((c) => (e.channel ? c.name === e.channel : c.service === e.service) && (!e.service || c.service === e.service));
  const entry = {key: e.key, date: new Date().toISOString(), channel: ch?.name};
  if (!ch) { entry.error = `no ${e.service} channel${e.channel ? ' named ' + e.channel : ''} in Buffer`; }
  else {
    const input = {channelId: ch.id, text: e.caption, assets: [{video: {url: e.video}}], metadata: meta(e, ch.service), schedulingType: 'automatic',
      ...(e.at ? {mode: 'customScheduled', dueAt: e.at} : {mode: 'shareNow'})};
    const d = await gql(`mutation($input: CreatePostInput!) { createPost(input: $input) { ... on PostActionSuccess { post { id } } ... on MutationError { message } } }`, {input})
      .catch((err) => ({createPost: {message: err.message}}));
    entry.ok = !!d.createPost.post; entry.post = d.createPost.post?.id; entry.error = d.createPost.message;
  }
  console.log(entry.ok ? `✓ ${e.key}` : `✗ ${e.key}: ${entry.error}`);
  log.push(entry);
}
fs.writeFileSync('campaigns/post-log.json', JSON.stringify(log, null, 2) + '\n');
