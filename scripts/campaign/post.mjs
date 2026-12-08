// Posts one rendered campaign video to a Buffer channel (Instagram Reel or TikTok), now or at a set time.
// Usage: node scripts/campaign/post.mjs <campaign> <id> <channel name in Buffer> [ISO time]
// Needs: BUFFER_API_KEY, gh logged in (uploads the MP4 to the "clips-<campaign>" release for a public URL)
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';

const [campaign, id, channelName, at] = process.argv.slice(2);
const mp4 = `out/campaigns/${campaign}/${id}.mp4`;
const caption = fs.readFileSync(`out/campaigns/${campaign}/${id}.txt`, 'utf8').trim();
const repo = process.env.GITHUB_REPOSITORY ?? 'Bellastone257/life-tips-shorts';
const tag = `clips-${campaign}`;
const asset = `${campaign}-${id}.mp4`;

try { execFileSync('gh', ['release', 'view', tag, '-R', repo], {stdio: 'ignore'}); }
catch { execFileSync('gh', ['release', 'create', tag, '-R', repo, '--title', `Clips: ${campaign}`, '--notes', 'Campaign videos']); }
fs.copyFileSync(mp4, `out/${asset}`);
execFileSync('gh', ['release', 'upload', tag, `out/${asset}`, '--clobber', '-R', repo], {stdio: 'inherit'});
const url = `https://github.com/${repo}/releases/download/${tag}/${asset}`;
await new Promise((r) => setTimeout(r, 15000));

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
const meta = {instagram: {instagram: {type: 'reel', shouldShareToFeed: true}}, tiktok: {tiktok: {}}, youtube: {youtube: {title: caption.split('\n')[0].replace(/#\S+/g, '').slice(0, 95), categoryId: '29', madeForKids: false, privacy: 'public', type: 'short'}}};
const {account} = await gql('query { account { organizations { id } } }');
let ch;
for (const org of account.organizations) {
  const {channels} = await gql('query($o: OrganizationId!) { channels(input: {organizationId: $o}) { id name service } }', {o: org.id});
  ch ??= channels.find((c) => c.name === channelName);
  if (!channelName) console.log(channels.map((c) => `${c.service}: ${c.name}`).join('\n'));
}
if (!ch) throw new Error(`No Buffer channel named "${channelName}"`);
const input = {channelId: ch.id, text: caption, assets: [{video: {url}}], metadata: meta[ch.service],
  ...(at ? {schedulingType: 'automatic', mode: 'customScheduled', dueAt: at} : {schedulingType: 'automatic', mode: 'shareNow'})};
const d = await gql(`mutation($input: CreatePostInput!) { createPost(input: $input) { ... on PostActionSuccess { post { id } } ... on MutationError { message } } }`, {input});
if (!d.createPost.post) throw new Error(d.createPost.message);
console.log(`✓ ${id} → ${ch.service} (${ch.name}) ${at ? 'scheduled for ' + at : 'posted'}: post ${d.createPost.post.id}`);
