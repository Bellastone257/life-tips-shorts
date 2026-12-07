// Content Rewards clipping pipeline. Does whatever is still missing for each active campaign:
//   1. download the brand's source videos           -> .cache/sources/<slug>/<sourceId>.mp4
//   2. transcribe them (whisper.cpp, word timings)  -> campaigns/<slug>/transcripts/<sourceId>.json + .txt
//   3. render every clip in clips.json not done yet -> out/campaigns/<slug>/<clipId>.mp4 + <clipId>.txt (post caption)
//   4. optional: upload to a GitHub release + post through Buffer, and record it in campaigns/<slug>/done.json
// Usage: node scripts/campaign/run.mjs [slug] [--no-transcribe] [--no-publish]
// Env: BROWSER_EXECUTABLE (optional), GH_TOKEN (release upload), BUFFER_API_KEY (posting), GITHUB_REPOSITORY
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const only = args.find((a) => !a.startsWith('--'));
const flag = (f) => args.includes(f);
const WHISPER_VERSION = '1.5.5';
const readJson = (p, d) => (fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : d);
const writeJson = (p, v) => fs.writeFileSync(p, JSON.stringify(v, null, 2) + '\n');
const sh = (cmd, a, opts = {}) => execFileSync(cmd, a, {stdio: 'inherit', ...opts});
const mmss = (ms) => `${String(Math.floor(ms / 60000)).padStart(2, '0')}:${String(Math.floor((ms / 1000) % 60)).padStart(2, '0')}`;

// ---------- 1. download ----------
function download(url, out) {
  fs.mkdirSync(path.dirname(out), {recursive: true});
  const drive = url.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?id=)([\w-]+)/);
  if (drive) return sh('gdown', ['--fuzzy', url, '-O', out]);
  if (/youtube\.com|youtu\.be|tiktok\.com|instagram\.com|twitch\.tv|x\.com|twitter\.com|kick\.com/.test(url)) {
    return sh('yt-dlp', ['-f', 'bv*[height<=1080][ext=mp4]+ba[ext=m4a]/b[height<=1080]/b', '--merge-output-format', 'mp4', '-o', out, url]);
  }
  sh('curl', ['-L', '--fail', '-o', out, url]);
}

// ---------- 2. transcribe ----------
async function transcribeFile(video, model, language) {
  const w = await import('@remotion/install-whisper-cpp');
  const dir = path.resolve('.whisper');
  await w.installWhisperCpp({to: dir, version: WHISPER_VERSION});
  await w.downloadWhisperModel({model, folder: dir});
  const wav = video.replace(/\.\w+$/, '.16k.wav');
  sh('ffmpeg', ['-y', '-loglevel', 'error', '-i', video, '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le', wav]);
  const out = await w.transcribe({
    inputPath: wav, whisperPath: dir, whisperCppVersion: WHISPER_VERSION, model,
    tokenLevelTimestamps: true, language, printOutput: false,
    onProgress: (p) => process.stdout.write(`\r  transcribing ${Math.round(p * 100)}%`),
  });
  console.log('');
  fs.rmSync(wav);
  const {captions} = w.toCaptions({whisperCppOutput: out});
  return captions.filter((c) => c.text.trim()).map((c) => [Math.round(c.startMs), Math.round(c.endMs), c.text]);
}

// Readable transcript for picking moments: one line per sentence-ish chunk, with timestamps in seconds.
function readable(words) {
  const lines = [];
  let cur = [];
  for (const wd of words) {
    cur.push(wd);
    const end = /[.!?]$/.test(wd[2].trim()) || wd[1] - cur[0][0] > 15000;
    if (end) { lines.push(cur); cur = []; }
  }
  if (cur.length) lines.push(cur);
  return lines.map((l) => `[${(l[0][0] / 1000).toFixed(1)}-${(l.at(-1)[1] / 1000).toFixed(1)}s ${mmss(l[0][0])}] ${l.map((w) => w[2]).join('').trim()}`).join('\n') + '\n';
}

// ---------- 3. render ----------
function probe(file) {
  const j = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:stream_side_data=rotation', '-of', 'json', file], {encoding: 'utf8'}));
  const s = j.streams[0];
  const rot = Math.abs(s.side_data_list?.[0]?.rotation ?? 0) === 90;
  return rot ? {w: s.height, h: s.width} : {w: s.width, h: s.height};
}

function captionText(brief, clip) {
  const r = brief.rules ?? {};
  const disclosure = r.disclosure ?? '#ad';
  const tags = [...(r.mentions ?? []), ...(r.hashtags ?? []), ...(clip.hashtags ?? [])].join(' ');
  return `${disclosure} ${clip.caption ?? clip.hook}\n\n${tags}`.trim().slice(0, 2200) + '\n';
}

function renderClip(slug, brief, clip, words) {
  const startMs = Math.round(clip.start * 1000);
  const endMs = Math.round(clip.end * 1000);
  const src = `.cache/sources/${slug}/${clip.source}.mp4`;
  const cutName = `_clips/${slug}-${clip.id}.mp4`;
  fs.mkdirSync('public/_clips', {recursive: true});
  // Pre-cut the segment so Remotion only bundles a few MB, not a 2-hour podcast.
  sh('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(clip.start), '-to', String(clip.end), '-i', src,
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', `public/${cutName}`]);
  const {w, h} = probe(`public/${cutName}`);
  const clipWords = words.filter(([s, e]) => s >= startMs - 100 && e <= endMs + 100).map(([s, e, t]) => [Math.max(0, s - startMs), e - startMs, t]);
  const props = {
    src: cutName, durationMs: endMs - startMs, srcWidth: w, srcHeight: h,
    hook: clip.hook ?? '', words: clipWords, layout: clip.layout ?? brief.style?.layout ?? 'blur',
    focusX: clip.focusX ?? 0.5, accent: brief.style?.accent, tag: brief.style?.tag,
  };
  const outDir = `out/campaigns/${slug}`;
  fs.mkdirSync(outDir, {recursive: true});
  writeJson(`${outDir}/${clip.id}.props.json`, props);
  const a = ['remotion', 'render', 'src/index.ts', 'Clip', `${outDir}/${clip.id}.mp4`, `--props=${outDir}/${clip.id}.props.json`, '--log=error'];
  if (process.env.BROWSER_EXECUTABLE) a.push(`--browser-executable=${process.env.BROWSER_EXECUTABLE}`);
  try { sh('npx', a); } finally { fs.rmSync(`public/${cutName}`, {force: true}); }
  fs.writeFileSync(`${outDir}/${clip.id}.txt`, captionText(brief, clip));
  console.log(`  ✓ rendered ${outDir}/${clip.id}.mp4`);
}

// ---------- 4. publish ----------
async function buffer(query, variables) {
  const res = await fetch('https://api.buffer.com', {
    method: 'POST',
    headers: {'Content-Type': 'application/json', Authorization: `Bearer ${process.env.BUFFER_API_KEY}`},
    body: JSON.stringify({query, variables}),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.errors) throw new Error(`Buffer API ${res.status}: ${JSON.stringify(json.errors ?? json).slice(0, 400)}`);
  return json.data;
}

async function postBuffer(brief, clip, text, videoUrl) {
  const wanted = new Set(brief.post?.bufferChannels ?? []);
  const meta = {
    youtube: {youtube: {title: (clip.title ?? clip.hook).replace(/\s+/g, ' ').slice(0, 95), categoryId: '24', madeForKids: false, privacy: 'public', type: 'short'}},
    instagram: {instagram: {type: 'reel', shouldShareToFeed: true}},
    tiktok: {tiktok: {}},
  };
  const {account} = await buffer('query { account { organizations { id } } }');
  const results = [];
  for (const org of account.organizations) {
    const {channels} = await buffer('query($o: OrganizationId!) { channels(input: {organizationId: $o}) { id name service } }', {o: org.id});
    for (const ch of channels.filter((c) => wanted.has(c.name) && meta[c.service])) {
      const d = await buffer(
        `mutation($input: CreatePostInput!) { createPost(input: $input) { ... on PostActionSuccess { post { id } } ... on MutationError { message } } }`,
        {input: {channelId: ch.id, text, schedulingType: 'automatic', mode: 'shareNow', assets: [{video: {url: videoUrl}}], metadata: meta[ch.service]}},
      ).catch((e) => ({createPost: {message: e.message}}));
      results.push({service: ch.service, channel: ch.name, ok: !!d.createPost.post, post: d.createPost.post?.id, error: d.createPost.message});
      console.log(d.createPost.post ? `  ✓ posted to ${ch.service} (${ch.name})` : `  ✗ ${ch.service} (${ch.name}): ${d.createPost.message}`);
    }
  }
  return results;
}

// ---------- main ----------
const slugs = fs.readdirSync('campaigns').filter((s) => fs.existsSync(`campaigns/${s}/brief.json`) && (!only || s === only));
for (const slug of slugs) {
  const dir = `campaigns/${slug}`;
  const brief = readJson(`${dir}/brief.json`);
  if (brief.status !== 'active' && !only) continue;
  console.log(`\n=== ${brief.name} (${slug}) ===`);
  const clips = readJson(`${dir}/clips.json`, []);
  const done = readJson(`${dir}/done.json`, []);
  const doneIds = new Set(done.map((d) => d.id));
  const todo = clips.filter((c) => !doneIds.has(c.id));
  fs.mkdirSync(`${dir}/transcripts`, {recursive: true});

  for (const s of brief.sources ?? []) {
    const video = `.cache/sources/${slug}/${s.id}.mp4`;
    const tPath = `${dir}/transcripts/${s.id}.json`;
    const needVideo = !fs.existsSync(tPath) || todo.some((c) => c.source === s.id);
    if (needVideo && !fs.existsSync(video)) { console.log(`  downloading ${s.id}`); download(s.url, video); }
    if (!fs.existsSync(tPath) && !flag('--no-transcribe')) {
      const lang = brief.language ?? 'en';
      const model = brief.whisperModel ?? (lang === 'en' ? 'small.en' : 'small');
      const words = await transcribeFile(video, model, lang);
      fs.writeFileSync(tPath, '[\n' + words.map((w) => JSON.stringify(w)).join(',\n') + '\n]\n');
      fs.writeFileSync(`${dir}/transcripts/${s.id}.txt`, readable(words));
      console.log(`  ✓ transcript ${tPath} (${words.length} words)`);
    }
  }

  for (const clip of todo) {
    const words = readJson(`${dir}/transcripts/${clip.source}.json`, []);
    renderClip(slug, brief, clip, words);
    const mp4 = `out/campaigns/${slug}/${clip.id}.mp4`;
    const text = fs.readFileSync(`out/campaigns/${slug}/${clip.id}.txt`, 'utf8');
    const entry = {id: clip.id, rendered: new Date().toISOString(), caption: text};
    if (!flag('--no-publish') && process.env.GH_TOKEN && process.env.GITHUB_REPOSITORY) {
      const tag = `clips-${slug}`;
      const asset = `${slug}-${clip.id}.mp4`;
      fs.copyFileSync(mp4, `out/${asset}`);
      try { execFileSync('gh', ['release', 'view', tag], {stdio: 'ignore'}); }
      catch { sh('gh', ['release', 'create', tag, '--title', `Clips: ${brief.name}`, '--notes', 'Rendered clips. Download, post, then submit the post link in Content Rewards.']); }
      sh('gh', ['release', 'upload', tag, `out/${asset}`, '--clobber']);
      entry.video = `https://github.com/${process.env.GITHUB_REPOSITORY}/releases/download/${tag}/${asset}`;
      if (process.env.BUFFER_API_KEY && brief.post?.auto && brief.post?.bufferChannels?.length) {
        await new Promise((r) => setTimeout(r, 15000)); // let the release asset become downloadable
        entry.posts = await postBuffer(brief, clip, text, entry.video);
      }
    }
    entry.submitted = false;
    done.push(entry);
    writeJson(`${dir}/done.json`, done);
  }
  if (!todo.length) console.log('  no new clips in clips.json');
}
