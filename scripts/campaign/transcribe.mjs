// Usage: node scripts/campaign/transcribe.mjs samsung-galaxy-foldable
// Writes footage/<name>.words.json (word timings) for every video that has speech. Needs internet the first time.
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {downloadWhisperModel, installWhisperCpp, toCaptions, transcribe} from '@remotion/install-whisper-cpp';
import {dirs, listFootage, probe, wordsFile} from './lib.mjs';

const campaign = process.argv[2];
const {footage} = dirs(campaign);
const WHISPER = path.resolve('.whisper');
const VERSION = '1.7.5';
const MODEL = 'base.en';

const todo = listFootage(footage).filter((f) => !fs.existsSync(wordsFile(footage, f)));
if (!todo.length) process.exit(console.log('Nothing to transcribe'));
await installWhisperCpp({to: WHISPER, version: VERSION, printOutput: false});
await downloadWhisperModel({folder: WHISPER, model: MODEL, printOutput: false});
for (const f of todo) {
  const file = path.join(footage, f);
  if (!probe(file).hasAudio) {
    fs.writeFileSync(wordsFile(footage, f), '[]\n');
    continue;
  }
  const wav = path.join(WHISPER, 'tmp.wav');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', file, '-ar', '16000', '-ac', '1', wav]);
  const out = await transcribe({inputPath: wav, whisperPath: WHISPER, whisperCppVersion: VERSION, model: MODEL, tokenLevelTimestamps: true, splitOnWord: true, printOutput: false});
  const {captions} = toCaptions({whisperCppOutput: out});
  // Whisper marks music / silence as [MUSIC], (upbeat music) etc. Drop those.
  const words = captions
    .map((c) => ({text: c.text.trim(), startMs: c.startMs, endMs: c.endMs}))
    .filter((w) => w.text && !/^[[(].*[\])]$/.test(w.text));
  fs.writeFileSync(wordsFile(footage, f), JSON.stringify(words) + '\n');
  console.log(`${f}: ${words.length} words`);
}
