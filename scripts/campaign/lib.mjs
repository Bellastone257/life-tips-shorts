import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export const VIDEO_EXT = /\.(mp4|mov|m4v|webm|mkv)$/i;
export const dirs = (campaign) => {
  const root = path.join('campaigns', campaign);
  if (!fs.existsSync(path.join(root, 'campaign.json'))) throw new Error(`No campaigns/${campaign}/campaign.json`);
  return {root, footage: path.join(root, 'footage'), clips: path.join(root, 'clips'), out: path.join('out', campaign)};
};
export const config = (campaign) => JSON.parse(fs.readFileSync(path.join(dirs(campaign).root, 'campaign.json'), 'utf8'));
/** Every video under footage/ (any subfolder), as paths relative to footage/. */
export const listFootage = (dir) => {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, {recursive: true}).map(String).filter((f) => VIDEO_EXT.test(f)).sort();
};
export const probe = (file) => {
  const j = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file]).toString());
  const v = j.streams.find((s) => s.codec_type === 'video');
  return {
    duration: Number(j.format.duration),
    width: v?.width ?? 0,
    height: v?.height ?? 0,
    hasAudio: j.streams.some((s) => s.codec_type === 'audio'),
  };
};
export const slug = (s) => s.replace(VIDEO_EXT, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();
export const wordsFile = (footageDir, rel) => path.join(footageDir, rel.replace(VIDEO_EXT, '.words.json'));
export const readJSON = (f, fallback) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : fallback);
