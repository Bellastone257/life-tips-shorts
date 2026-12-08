import React from 'react';
import {AbsoluteFill, Audio, OffthreadVideo, Sequence, Series, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont} from '@remotion/fonts';

loadFont({family: 'Fredoka', url: staticFile('fonts/Fredoka-Bold.ttf'), weight: '700'});

/** A vertical montage of short shots from approved footage, with a hook and on-screen text lines. */
export type MontageProps = {
  shots: {src: string; from: number; dur: number}[]; // seconds
  hook: string; // shown at the top for hookSeconds. CAPS words get the accent color.
  hookSeconds?: number;
  lines: {at: number; text: string}[]; // captions, each shown until the next one (seconds)
  end?: {title: string; sub?: string}; // closing card text (over the last shot)
  music?: string; // file in public/
  sourceVolume?: number; // 0 = mute the footage
  accent?: string;
};

export const montageFrames = (p: MontageProps) => Math.round(p.shots.reduce((n, s) => n + s.dur, 0) * 30);

const FONT: React.CSSProperties = {fontFamily: 'Fredoka, sans-serif', fontWeight: 700};
const isCaps = (w: string) => w.replace(/[^A-Za-zÀ-ÿ]/g, '').length > 1 && w === w.toUpperCase();

const Line: React.FC<{text: string; accent: string}> = ({text, accent}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame, fps, config: {damping: 14, stiffness: 220}, durationInFrames: 10});
  return (
    <div style={{position: 'absolute', top: 1330, left: 60, right: 60, textAlign: 'center', ...FONT, fontSize: 64, lineHeight: 1.2, color: 'white', WebkitTextStroke: '11px #000', paintOrder: 'stroke fill', transform: `translateY(${(1 - s) * 30}px)`, opacity: s}}>
      {text.split(' ').map((w, i) => (
        <span key={i} style={{color: isCaps(w) ? accent : undefined}}>{w} </span>
      ))}
    </div>
  );
};

const Hook: React.FC<{text: string; accent: string; seconds: number}> = ({text, accent, seconds}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const out = interpolate(frame, [seconds * fps - 8, seconds * fps], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', top: 230, left: 60, right: 60, display: 'flex', justifyContent: 'center', opacity: out}}>
      <div style={{...FONT, fontSize: 68, lineHeight: 1.15, textAlign: 'center', background: 'white', color: '#111', padding: '22px 32px', borderRadius: 26, boxShadow: '0 12px 40px rgba(0,0,0,0.35)'}}>
        {text.split(' ').map((w, i) => {
          const s = spring({frame: frame - i * 2, fps, config: {damping: 12, stiffness: 240}});
          return <span key={i} style={{display: 'inline-block', margin: '0 9px', transform: `scale(${s})`, color: isCaps(w) ? accent : undefined}}>{w}</span>;
        })}
      </div>
    </div>
  );
};

const EndCard: React.FC<{title: string; sub?: string}> = ({title, sub}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame, fps, config: {damping: 14}});
  return (
    <AbsoluteFill style={{background: `rgba(0,0,0,${0.55 * s})`, alignItems: 'center', justifyContent: 'center', ...FONT, color: 'white', textAlign: 'center', padding: 80}}>
      <div style={{fontSize: 74, lineHeight: 1.2, transform: `scale(${0.8 + 0.2 * s})`, opacity: s}}>{title}</div>
      {sub ? <div style={{fontSize: 44, marginTop: 34, opacity: s, color: '#FFD9D2'}}>{sub}</div> : null}
    </AbsoluteFill>
  );
};

export const MontageVideo: React.FC<MontageProps> = ({shots, hook, hookSeconds = 3, lines, end, music, sourceVolume = 0, accent = '#FF4D5E'}) => {
  const {fps, durationInFrames} = useVideoConfig();
  const total = durationInFrames / fps;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Series>
        {shots.map((s, i) => (
          <Series.Sequence key={i} durationInFrames={Math.round(s.dur * fps)}>
            <OffthreadVideo src={staticFile(s.src)} startFrom={Math.round(s.from * fps)} volume={sourceVolume} muted={sourceVolume === 0} style={{width: 1080, height: 1920, objectFit: 'cover'}} />
          </Series.Sequence>
        ))}
      </Series>
      {music ? <Audio src={staticFile(music)} volume={(f) => interpolate(f, [0, 15, durationInFrames - 30, durationInFrames], [0, 0.8, 0.8, 0], {extrapolateRight: 'clamp'})} /> : null}
      {lines.map((l, i) => {
        const next = lines[i + 1]?.at ?? (end ? total - 3.5 : total);
        return (
          <Sequence key={i} from={Math.round(l.at * fps)} durationInFrames={Math.max(1, Math.round((next - l.at) * fps))} layout="none">
            <Line text={l.text} accent={accent} />
          </Sequence>
        );
      })}
      <Hook text={hook} accent={accent} seconds={hookSeconds} />
      {end ? (
        <Sequence from={Math.round((total - 3.5) * fps)} layout="none">
          <EndCard title={end.title} sub={end.sub} />
        </Sequence>
      ) : null}
    </AbsoluteFill>
  );
};
