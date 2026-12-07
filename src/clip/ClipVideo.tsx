import React, {useMemo} from 'react';
import {AbsoluteFill, OffthreadVideo, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {createTikTokStyleCaptions} from '@remotion/captions';
import type {TikTokPage} from '@remotion/captions';
import type {ClipProps} from './types';

loadFont({family: 'Fredoka', url: staticFile('fonts/Fredoka-Bold.ttf'), weight: '700'});

const FONT: React.CSSProperties = {fontFamily: 'Fredoka, "Noto Color Emoji", sans-serif', fontWeight: 700};
const W = 1080;
const H = 1920;

const isCaps = (w: string) => w.replace(/[^A-Za-z]/g, '').length > 1 && w === w.toUpperCase() && /[A-Z]/.test(w);

const Hook: React.FC<{text: string; accent: string}> = ({text, accent}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame, fps, config: {damping: 13, stiffness: 180}});
  return (
    <div style={{position: 'absolute', top: 170, left: 60, right: 60, display: 'flex', justifyContent: 'center'}}>
      <div
        style={{
          ...FONT,
          background: 'white',
          color: '#111',
          fontSize: 66,
          lineHeight: 1.15,
          textAlign: 'center',
          padding: '22px 34px',
          borderRadius: 26,
          boxShadow: '0 12px 40px rgba(0,0,0,0.35)',
          transform: `scale(${0.6 + 0.4 * s})`,
          opacity: s,
        }}
      >
        {text.split(' ').map((w, i) => (
          <span key={i} style={{color: isCaps(w) ? accent : undefined}}>
            {w}{' '}
          </span>
        ))}
      </div>
    </div>
  );
};

const CaptionPage: React.FC<{page: TikTokPage; accent: string}> = ({page, accent}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = page.startMs + (frame / fps) * 1000;
  const s = spring({frame, fps, config: {damping: 14, stiffness: 260}, durationInFrames: 6});
  return (
    <div
      style={{
        position: 'absolute',
        top: 1300,
        left: 70,
        right: 70,
        textAlign: 'center',
        ...FONT,
        fontSize: 92,
        lineHeight: 1.1,
        color: 'white',
        WebkitTextStroke: '14px #000',
        paintOrder: 'stroke fill',
        textTransform: 'uppercase',
        transform: `scale(${0.85 + 0.15 * s})`,
      }}
    >
      {page.tokens.map((tok, i) => {
        const active = t >= tok.fromMs && t < tok.toMs;
        return (
          <span key={i} style={{color: active ? accent : 'white', whiteSpace: 'pre'}}>
            {tok.text}
          </span>
        );
      })}
    </div>
  );
};

export const ClipVideo: React.FC<ClipProps> = ({src, srcWidth, srcHeight, hook, words, layout = 'blur', focusX = 0.5, accent = '#FFD23F', tag}) => {
  const {fps} = useVideoConfig();
  const video = staticFile(src);
  const pages = useMemo(
    () =>
      createTikTokStyleCaptions({
        captions: words.map(([startMs, endMs, text]) => ({text, startMs, endMs, timestampMs: null, confidence: null})),
        combineTokensWithinMilliseconds: 900,
      }).pages,
    [words],
  );

  // Foreground size: whole frame fitted to the width (blur layout) or covering the screen (crop layout).
  const fgH = Math.round((W / srcWidth) * srcHeight);
  const vertical = srcHeight / srcWidth > 1.5;
  const crop = layout === 'crop' || vertical;

  return (
    <AbsoluteFill style={{background: '#000'}}>
      {crop ? (
        <OffthreadVideo src={video} style={{width: W, height: H, objectFit: 'cover', objectPosition: `${focusX * 100}% 50%`}} />
      ) : (
        <>
          <OffthreadVideo
            src={video}
            muted
            style={{width: W, height: H, objectFit: 'cover', filter: 'blur(40px) brightness(0.55)', transform: 'scale(1.15)'}}
          />
          <div style={{position: 'absolute', top: (H - fgH) / 2 - 40, left: 0, width: W, height: fgH}}>
            <OffthreadVideo src={video} style={{width: W, height: fgH, objectFit: 'cover'}} />
          </div>
        </>
      )}
      {hook ? <Hook text={hook} accent={accent} /> : null}
      {pages.map((p, i) => {
        const from = Math.round((p.startMs / 1000) * fps);
        const next = pages[i + 1];
        const end = next ? Math.round((next.startMs / 1000) * fps) : from + Math.round((p.durationMs / 1000) * fps) + 15;
        return (
          <Sequence key={i} from={from} durationInFrames={Math.max(1, end - from)} layout="none">
            <CaptionPage page={p} accent={accent} />
          </Sequence>
        );
      })}
      {tag ? (
        <div style={{position: 'absolute', bottom: 150, width: W, textAlign: 'center', ...FONT, fontSize: 40, color: 'rgba(255,255,255,0.85)'}}>
          {tag}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
