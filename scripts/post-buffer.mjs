// Posts today's video to every connected Buffer channel (YouTube, TikTok, Instagram), right away.
// Usage: node scripts/post-buffer.mjs <lesson-id> <public-video-url>
//        node scripts/post-buffer.mjs --long out/compilation.json <public-video-url>   (monthly long video, YouTube only)
// Env: BUFFER_API_KEY  (Buffer > Settings > API)
import fs from 'node:fs';

const long = process.argv[2] === '--long';
const [id, videoUrl] = long ? process.argv.slice(3) : process.argv.slice(2);
const channel = fs.existsSync('channel.json') ? JSON.parse(fs.readFileSync('channel.json', 'utf8')) : {};
const productLine = channel.productUrl ? `📘 ${channel.productName}: ${channel.productUrl}\n\n` : '';
const lesson = long
  ? (() => { const c = JSON.parse(fs.readFileSync(id, 'utf8')); return {title: c.title, description: c.description, tags: []}; })()
  : JSON.parse(fs.readFileSync(`lessons/${id}.json`, 'utf8'));
const KEY = process.env.BUFFER_API_KEY;
if (!KEY) throw new Error('BUFFER_API_KEY missing');

async function gql(query, variables = {}) {
  const res = await fetch('https://api.buffer.com', {
    method: 'POST',
    headers: {'Content-Type': 'application/json', Authorization: `Bearer ${KEY}`},
    body: JSON.stringify({query, variables}),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.errors) throw new Error(`Buffer API ${res.status}: ${JSON.stringify(json.errors ?? json).slice(0, 500)}`);
  return json.data;
}

const hashtags = lesson.tags.filter((t) => !t.includes(' ')).slice(0, 5).map((t) => `#${t}`).join(' ');
const shortTitle = lesson.title.replace(/#\S+/g, '').trim();
const captions = {
  youtube: productLine + lesson.description,
  tiktok: `${shortTitle}\n\n${channel.productUrl ? '📘 30-day challenge: link in bio\n\n' : ''}Pause & guess before the answer 👀 Comment what you picked!\n\n${hashtags}`.slice(0, 2200),
  instagram: `${shortTitle}\n\nPause & guess before the answer 👀 Comment what you picked!\nSave this for later 💜\n\n${hashtags}`.slice(0, 2200),
};
const metadataFor = {
  youtube: {youtube: {title: lesson.title.slice(0, 100), categoryId: '27', madeForKids: false, privacy: 'public', type: long ? 'regularVideo' : 'short'}},
  instagram: {instagram: {type: 'reel', shouldShareToFeed: true}},
  tiktok: {tiktok: {}},
};

const {account} = await gql('query { account { organizations { id name } } }');
const results = [];
for (const org of account.organizations) {
  const {channels} = await gql('query($o: OrganizationId!) { channels(input: {organizationId: $o}) { id name service } }', {o: org.id});
  for (const ch of channels) {
    if (!metadataFor[ch.service] || (long && ch.service !== 'youtube')) continue;
    const data = await gql(
      `mutation($input: CreatePostInput!) { createPost(input: $input) {
         ... on PostActionSuccess { post { id } }
         ... on MutationError { message } } }`,
      {
        input: {
          channelId: ch.id,
          text: captions[ch.service],
          schedulingType: 'automatic',
          mode: 'shareNow',
          assets: [{video: {url: videoUrl, metadata: {thumbnailOffset: long ? 1500 : 9500}}}],
          metadata: metadataFor[ch.service],
        },
      },
    ).catch((e) => ({createPost: {message: e.message}}));
    const r = data.createPost;
    results.push({service: ch.service, channel: ch.name, ok: !!r.post, post: r.post?.id, error: r.message});
    console.log(r.post ? `✓ ${ch.service} (${ch.name}) post ${r.post.id}` : `✗ ${ch.service} (${ch.name}): ${r.message}`);
  }
}
if (!results.length) throw new Error('No YouTube/TikTok/Instagram channels connected in Buffer');

if (long) {
  const log = fs.existsSync('compilations.json') ? JSON.parse(fs.readFileSync('compilations.json', 'utf8')) : [];
  log.push({file: id, date: new Date().toISOString(), video: videoUrl, buffer: results});
  fs.writeFileSync('compilations.json', JSON.stringify(log, null, 2) + '\n');
  process.exit(results.some((r) => r.ok) ? 0 : 1);
}
const posted = fs.existsSync('posted.json') ? JSON.parse(fs.readFileSync('posted.json', 'utf8')) : [];
posted.push({id, date: new Date().toISOString(), video: videoUrl, buffer: results});
fs.writeFileSync('posted.json', JSON.stringify(posted, null, 2) + '\n');
if (!results.some((r) => r.ok)) process.exit(1);
