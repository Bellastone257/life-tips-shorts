import React from 'react';
import {AbsoluteFill, OffthreadVideo, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont} from '@remotion/fonts';

loadFont({family: 'Fredoka', url: staticFile('fonts/Fredoka-Bold.ttf'), weight: '700'});

export const CLIP_FPS = 30;
export type Word = {text: string; startMs: number; endMs: number};
export type ClipProps = {
  /** Path inside public/, e.g. _footage/samsung-galaxy-foldable/ad1.mp4 */
  src: string;
  startSec: number;
  endSec: number;
  hook: string;
  /** Word-level captions, times relative to the clip start. Optional. */
  words: Word[];
  accent: string;
  /** 'blur' = fit whole frame on a blurred copy (for landscape/square footage), 'cover' = crop to fill. */
  fit: 'blur' | 'cover';
  hookSeconds: number;
};

export const clipFrames = (p: ClipProps) => Math.max(1, Math.round((p.endSec - p.startSec) * CLIP_FPS));

const FONT: React.CSSProperties = {fontFamily: 'Fredoka, "Noto Color Emoji", sans-serif', fontWeight: 700};
const isCaps = (w: string) => w.length > 1 && w === w.toUpperCase() && /[A-Z]/.test(w);

/** The hook: on screen from frame 0, so it is always inside the first 2 seconds. */
const Hook: React.FC<{text: string; seconds: number}> = ({text, seconds}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame, fps, config: {damping: 13, stiffness: 260}, from: 0.85});
  const out = interpolate(frame, [seconds * fps - 6, seconds * fps], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  if (out <= 0) return null;
  return (
    <AbsoluteFill style={{alignItems: 'center', paddingTop: 300, opacity: out}}>
      <div
        style={{
          ...FONT,
          transform: `scale(${s})`,
          background: 'white',
          color: '#111',
          fontSize: 74,
          lineHeight: 1.15,
          padding: '26px 40px',
          borderRadius: 28,
          maxWidth: 900,
          textAlign: 'center',
          boxShadow: '0 12px 40px rgba(0,0,0,0.35)',
        }}
      >
        {text.split(' ').map((w, i) => (
          <span key={i} style={{color: isCaps(w) ? '#6A3FE0' : undefined}}>
            {w}{' '}
          </span>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** Karaoke captions: 3-word pages, the spoken word is highlighted. */
const Captions: React.FC<{words: Word[]; accent: string}> = ({words, accent}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const ms = (frame / fps) * 1000;
  const pages: Word[][] = [];
  for (const w of words) {
    const last = pages[pages.length - 1];
    if (!last || last.length >= 3 || w.startMs - last[last.length - 1].endMs > 600) pages.push([w]);
    else last.push(w);
  }
  const page = pages.find((p, i) => ms >= p[0].startMs && ms < (pages[i + 1]?.[0].startMs ?? p[p.length - 1].endMs + 400));
  if (!page) return null;
  const pop = spring({frame: frame - Math.round((page[0].startMs / 1000) * fps), fps, config: {damping: 12, stiffness: 300}, from: 0.8});
  return (
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 520}}>
      <div style={{...FONT, fontSize: 84, textAlign: 'center', maxWidth: 960, transform: `scale(${pop})`, lineHeight: 1.1}}>
        {page.map((w, i) => {
          const on = ms >= w.startMs && ms < w.endMs + 80;
          return (
            <span
              key={i}
              style={{
                color: on ? accent : 'white',
                WebkitTextStroke: '12px #000',
                paintOrder: 'stroke fill',
                margin: '0 14px',
                display: 'inline-block',
                textTransform: 'uppercase',
              }}
            >
              {w.text.trim()}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

export const ClipVideo: React.FC<ClipProps> = (p) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const src = staticFile(p.src);
  const trimBefore = Math.round(p.startSec * CLIP_FPS);
  return (
    <AbsoluteFill style={{background: 'black'}}>
      {p.fit === 'blur' && (
        <AbsoluteFill style={{filter: 'blur(40px) brightness(0.55)', transform: 'scale(1.25)'}}>
          <OffthreadVideo src={src} trimBefore={trimBefore} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} />
        </AbsoluteFill>
      )}
      <AbsoluteFill>
        <OffthreadVideo
          src={src}
          trimBefore={trimBefore}
          style={{width: '100%', height: '100%', objectFit: p.fit === 'blur' ? 'contain' : 'cover'}}
        />
      </AbsoluteFill>
      {p.words.length > 0 && <Captions words={p.words} accent={p.accent} />}
      <Hook text={p.hook} seconds={p.hookSeconds} />
      <div
        style={{
          position: 'absolute',
          left: 0,
          bottom: 0,
          height: 10,
          width: `${(frame / durationInFrames) * 100}%`,
          background: p.accent,
        }}
      />
    </AbsoluteFill>
  );
};
