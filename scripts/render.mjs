// Usage: node scripts/render.mjs 002  -> out/002.mp4
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
const id = process.argv[2];
const episode = JSON.parse(fs.readFileSync(`lessons/${id}.json`, 'utf8'));
fs.mkdirSync('out', {recursive: true});
fs.writeFileSync('out/props.json', JSON.stringify({lesson: episode}));
const args = ['remotion', 'render', 'src/index.ts', 'Lesson', `out/${id}.mp4`, '--props=out/props.json', '--log=error'];
if (process.env.BROWSER_EXECUTABLE) args.push(`--browser-executable=${process.env.BROWSER_EXECUTABLE}`);
execFileSync('npx', args, {stdio: 'inherit'});
console.log(`rendered out/${id}.mp4`);
