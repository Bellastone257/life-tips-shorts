import React from 'react';
import {AbsoluteFill, OffthreadVideo, Series, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont} from '@remotion/fonts';

loadFont({family: 'Fredoka', url: staticFile('fonts/Fredoka-Bold.ttf'), weight: '700'});

/** A vertical edit made of approved footage segments, with our own text hook in the first seconds. */
export type EditProps = {
  segments: {src: string; from: number; to: number}[]; // src inside public/, seconds
  hook: string; // CAPS words get the accent color
  hookSeconds?: number; // default 2.8
  hookY?: number; // top of the hook box in px (default 1260, the lower third)
  accent?: string;
};

export const editFrames = (p: EditProps) => Math.round(p.segments.reduce((n, s) => n + (s.to - s.from), 0) * 30);

const isCaps = (w: string) => w.replace(/[^A-Za-z]/g, '').length > 1 && w === w.toUpperCase();

const Hook: React.FC<{text: string; y: number; accent: string; seconds: number}> = ({text, y, accent, seconds}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const out = interpolate(frame, [seconds * fps - 8, seconds * fps], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  if (out <= 0) return null;
  return (
    <div style={{position: 'absolute', top: y, left: 70, right: 70, display: 'flex', justifyContent: 'center', opacity: out}}>
      <div style={{fontFamily: 'Fredoka, sans-serif', fontWeight: 700, fontSize: 70, lineHeight: 1.15, textAlign: 'center', background: 'white', color: '#111', padding: '22px 34px', borderRadius: 26, boxShadow: '0 12px 40px rgba(0,0,0,0.3)'}}>
        {text.split(' ').map((w, i) => {
          const s = spring({frame: frame - i * 2, fps, config: {damping: 12, stiffness: 240}});
          return (
            <span key={i} style={{display: 'inline-block', margin: '0 9px', transform: `scale(${s})`, color: isCaps(w) ? accent : undefined}}>
              {w}
            </span>
          );
        })}
      </div>
    </div>
  );
};

export const EditVideo: React.FC<EditProps> = ({segments, hook, hookSeconds = 2.8, hookY = 1260, accent = '#6B4EE6'}) => {
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Series>
        {segments.map((s, i) => (
          <Series.Sequence key={i} durationInFrames={Math.round((s.to - s.from) * fps)}>
            <OffthreadVideo
              src={staticFile(s.src)}
              startFrom={Math.round(s.from * fps)}
              endAt={Math.round(s.to * fps)}
              style={{width: 1080, height: 1920, objectFit: 'cover'}}
            />
          </Series.Sequence>
        ))}
      </Series>
      <Hook text={hook} y={hookY} accent={accent} seconds={hookSeconds} />
    </AbsoluteFill>
  );
};
