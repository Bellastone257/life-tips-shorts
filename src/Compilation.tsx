import React from 'react';
import {AbsoluteFill, Audio, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {FPS, LessonVideo, lessonFrames} from './lesson/LessonVideo';
import {Lia} from './lesson/Lia';
import type {Lesson} from './lesson/types';

loadFont({family: 'Fredoka', url: staticFile('fonts/Fredoka-Bold.ttf'), weight: '700'});
const INK = '#2E2340';
const F: React.CSSProperties = {fontFamily: 'Fredoka, "Noto Color Emoji", sans-serif', fontWeight: 700, color: INK};

export const INTRO = 5 * FPS;
export const CARD = Math.round(2.5 * FPS);
export const OUTRO = 7 * FPS;
export type CompilationProps = {title: string; lessons: Lesson[]};

export const shortTitle = (l: Lesson) =>
  l.title.replace(/#\S+/g, '').replace(/\p{Extended_Pictographic}|️/gu, '').replace(/\s+/g, ' ').trim();
export const compilationFrames = (p: CompilationProps) =>
  INTRO + OUTRO + p.lessons.reduce((n, l) => n + CARD + lessonFrames(l), 0);

const Bg: React.FC = () => <AbsoluteFill style={{background: 'linear-gradient(135deg, #FFE9D6, #FFD3C2 55%, #E9DDFF)'}} />;

const Pop: React.FC<{children: React.ReactNode; delay?: number}> = ({children, delay = 0}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: f - delay, fps, config: {damping: 12}});
  return <div style={{transform: `scale(${s})`}}>{children}</div>;
};

const Intro: React.FC<{title: string; n: number}> = ({title, n}) => (
  <AbsoluteFill>
    <Bg />
    <div style={{position: 'absolute', left: 120, top: 250, width: 1100}}>
      <Pop><div style={{...F, fontSize: 40, color: '#5B4BDB', letterSpacing: 3}}>LIA EXPLAINS</div></Pop>
      <Pop delay={5}><div style={{...F, fontSize: 104, lineHeight: 1.05, marginTop: 20}}>{title}</div></Pop>
      <Pop delay={12}><div style={{...F, fontSize: 44, marginTop: 30, color: '#6B5A7E'}}>{n} quizzes · pause &amp; guess before each answer 👀</div></Pop>
    </div>
    <div style={{position: 'absolute', right: 130, bottom: -30}}><Lia who="lia" mood="happy" glasses armUp height={1000} /></div>
    <Audio src={staticFile('sfx/sparkle.wav')} />
  </AbsoluteFill>
);

const NumberCard: React.FC<{i: number; n: number; title: string}> = ({i, n, title}) => (
  <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
    <Bg />
    <Pop><div style={{...F, fontSize: 220, color: '#5B4BDB', textAlign: 'center'}}>#{i}</div></Pop>
    <Pop delay={6}><div style={{...F, fontSize: 64, textAlign: 'center', maxWidth: 1400}}>{title}</div></Pop>
    <div style={{...F, position: 'absolute', bottom: 60, fontSize: 34, color: '#6B5A7E'}}>{i} / {n}</div>
    <Audio src={staticFile('sfx/whoosh.wav')} />
  </AbsoluteFill>
);

const Framed: React.FC<{lesson: Lesson; i: number; n: number}> = ({lesson, i, n}) => (
  <AbsoluteFill>
    <Bg />
    {/* the original 9:16 lesson, centred */}
    <div style={{position: 'absolute', left: (1920 - 607.5) / 2, top: 0, width: 1080, height: 1920, transform: 'scale(0.5625)', transformOrigin: 'top left', borderRadius: 40, overflow: 'hidden', boxShadow: `0 0 0 12px ${INK}`}}>
      <LessonVideo lesson={lesson} />
    </div>
    <div style={{position: 'absolute', left: 60, top: 90, width: 520}}>
      <div style={{...F, fontSize: 150, color: '#5B4BDB'}}>#{i}</div>
      <div style={{...F, fontSize: 52, lineHeight: 1.12}}>{shortTitle(lesson)}</div>
    </div>
    <div style={{position: 'absolute', right: 70, top: 120, width: 480, textAlign: 'center'}}>
      <div style={{...F, fontSize: 50, lineHeight: 1.15}}>Pause &amp; guess before the answer! 👀</div>
      <div style={{...F, fontSize: 38, marginTop: 60, color: '#6B5A7E'}}>Trick {i} of {n}</div>
      <div style={{height: 22, background: 'rgba(46,35,64,0.15)', borderRadius: 11, marginTop: 18, overflow: 'hidden'}}>
        <div style={{width: `${(i / n) * 100}%`, height: '100%', background: '#5B4BDB'}} />
      </div>
      <div style={{...F, fontSize: 40, marginTop: 90, background: '#FF4E45', color: 'white', borderRadius: 24, padding: '18px 0', border: `6px solid ${INK}`}}>SUBSCRIBE 🔔</div>
    </div>
  </AbsoluteFill>
);

const Outro: React.FC = () => (
  <AbsoluteFill>
    <Bg />
    <div style={{position: 'absolute', left: 120, top: 300, width: 1050}}>
      <Pop><div style={{...F, fontSize: 96, lineHeight: 1.05}}>How many did you get right? 🧠</div></Pop>
      <Pop delay={8}><div style={{...F, fontSize: 52, marginTop: 40, color: '#5B4BDB'}}>Tell me in the comments and subscribe for a new trick every day 💜</div></Pop>
    </div>
    <div style={{position: 'absolute', right: 130, bottom: -30}}><Lia who="lia" mood="love" glasses armUp height={1000} /></div>
    <Audio src={staticFile('sfx/sparkle.wav')} />
  </AbsoluteFill>
);

export const Compilation: React.FC<CompilationProps> = ({title, lessons}) => {
  let from = INTRO;
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={INTRO}><Intro title={title} n={lessons.length} /></Sequence>
      {lessons.map((l, k) => {
        const d = lessonFrames(l);
        const start = from;
        from += CARD + d;
        return (
          <React.Fragment key={l.id}>
            <Sequence from={start} durationInFrames={CARD}><NumberCard i={k + 1} n={lessons.length} title={shortTitle(l)} /></Sequence>
            <Sequence from={start + CARD} durationInFrames={d}><Framed lesson={l} i={k + 1} n={lessons.length} /></Sequence>
          </React.Fragment>
        );
      })}
      <Sequence from={from} durationInFrames={OUTRO}><Outro /></Sequence>
    </AbsoluteFill>
  );
};
