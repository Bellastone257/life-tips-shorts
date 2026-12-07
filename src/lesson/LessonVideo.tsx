import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  random,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {Lia} from './Lia';
import type {PMood} from './Lia';
import type {Beat, Lesson} from './types';

loadFont({family: 'Fredoka', url: staticFile('fonts/Fredoka-Bold.ttf'), weight: '700'});

export const FPS = 30;
const INK = '#2E2340';
const FONT: React.CSSProperties = {fontFamily: 'Fredoka, "Noto Color Emoji", sans-serif', fontWeight: 700};
const ANSWER_COLORS = ['#FF6B81', '#2EC4B6', '#FF9F1C', '#8E7CFF'];

export const beatFrames = (b: Beat) => Math.round((b.type === 'countdown' ? 3 : b.seconds) * FPS);
export const lessonFrames = (l: Lesson) => l.beats.reduce((n, b) => n + beatFrames(b), 0);

const usePop = (delay = 0, damping = 11) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return spring({frame: frame - delay, fps, config: {damping, stiffness: 200}});
};

/** Text where each word pops in. Words in CAPS get the accent color. */
const PopText: React.FC<{text: string; size: number; color?: string; accent?: string; stroke?: boolean; speed?: number}> = ({
  text,
  size,
  color = 'white',
  accent = '#FFD166',
  stroke = true,
  speed = 2,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', ...FONT, fontSize: size, lineHeight: 1.15}}>
      {text.split(' ').map((w, i) => {
        const s = spring({frame: frame - i * speed, fps, config: {damping: 12, stiffness: 240}});
        const caps = w.length > 1 && w === w.toUpperCase() && /[A-Z]/.test(w);
        return (
          <span
            key={i}
            style={{
              display: 'inline-block',
              margin: `0 ${size * 0.24}px`,
              transform: `scale(${s}) translateY(${(1 - s) * 20}px)`,
              color: caps ? accent : color,
              ...(stroke ? {WebkitTextStroke: `${size * 0.13}px ${INK}`, paintOrder: 'stroke fill'} : {}),
            }}
          >
            {w}
          </span>
        );
      })}
    </div>
  );
};

/** Cozy study room. Drawn once, slowly drifting so the frame never looks frozen. */
const Room: React.FC<{theme: [string, string]}> = ({theme}) => {
  const frame = useCurrentFrame();
  const drift = Math.sin(frame / 90) * 10;
  return (
    <AbsoluteFill style={{background: `linear-gradient(${theme[0]}, ${theme[1]})`}}>
      {/* polka dots */}
      {new Array(14).fill(0).map((_, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: random('dx' + i) * 1080 + drift,
            top: random('dy' + i) * 1920 - ((frame * 0.6 * (1 + random('ds' + i))) % 200),
            width: 26,
            height: 26,
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.35)',
          }}
        />
      ))}
      {/* window */}
      <div style={{position: 'absolute', right: 70, top: 1170, width: 260, height: 300, background: '#BDE4FF', border: `8px solid ${INK}`, borderRadius: 20, overflow: 'hidden'}}>
        <div style={{position: 'absolute', left: 30 + drift, top: 40, width: 120, height: 40, borderRadius: 20, background: 'white'}} />
        <div style={{position: 'absolute', left: 118, top: 0, bottom: 0, width: 8, background: INK}} />
        <div style={{position: 'absolute', top: 140, left: 0, right: 0, height: 8, background: INK}} />
      </div>
      {/* shelf + books + plant */}
      <div style={{position: 'absolute', right: 40, top: 1560, width: 330, height: 22, background: '#B07A52', border: `6px solid ${INK}`, borderRadius: 8}} />
      {['#FF7A8A', '#7AC4FF', '#FFD166'].map((c, i) => (
        <div key={c} style={{position: 'absolute', right: 300 - i * 46, top: 1450 + (i === 1 ? 14 : 0), width: 40, height: i === 1 ? 96 : 110, background: c, border: `6px solid ${INK}`, borderRadius: 6}} />
      ))}
      <svg style={{position: 'absolute', right: 70, top: 1420}} width={110} height={150} viewBox="0 0 110 150">
        <g transform={`rotate(${Math.sin(frame / 25) * 3} 55 90)`}>
          <path d="M55 90 C 20 60, 10 20, 30 10 C 45 30, 55 60, 55 90 C 60 50, 75 20, 95 15 C 100 45, 80 75, 55 90" fill="#6FBF8E" stroke={INK} strokeWidth={5} />
        </g>
        <path d="M25 88 L 85 88 L 78 145 L 32 145 Z" fill="#E98B5E" stroke={INK} strokeWidth={5} />
      </svg>
      {/* floor */}
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 150, background: '#E2B48C', borderTop: `8px solid ${INK}`}} />
    </AbsoluteFill>
  );
};

const Card: React.FC<{children: React.ReactNode; color?: string; top?: number}> = ({children, color = '#5B4BDB', top = 300}) => {
  const s = usePop();
  return (
    <div
      style={{
        position: 'absolute',
        top,
        left: 60,
        right: 60,
        background: color,
        border: `8px solid ${INK}`,
        borderRadius: 48,
        padding: '40px 40px 46px',
        boxShadow: `0 16px 0 ${INK}`,
        transform: `scale(${interpolate(s, [0, 1], [0.7, 1])})`,
        opacity: s,
      }}
    >
      {children}
    </div>
  );
};

const Answers: React.FC<{answers: string[]; correct?: number; reveal: boolean}> = ({answers, correct, reveal}) => {
  const frame = useCurrentFrame();
  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: 24}}>
      {answers.map((a, i) => {
        const pop = usePop(reveal ? 0 : 8 + i * 5);
        const isRight = reveal && i === correct;
        const isWrong = reveal && correct !== undefined && i !== correct;
        const shake = isWrong && frame < 12 ? Math.sin(frame * 2.5) * 10 : 0;
        const glow = isRight ? 1 + Math.sin(frame / 4) * 0.03 : 1;
        return (
          <div
            key={i}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 24,
              background: isRight ? '#C9F7D6' : 'white',
              border: `8px solid ${isRight ? '#1E9E5A' : INK}`,
              borderRadius: 40,
              padding: '20px 28px',
              boxShadow: `0 12px 0 ${INK}`,
              ...FONT,
              fontSize: 50,
              color: INK,
              opacity: isWrong ? 0.4 : 1,
              transform: `translateX(${shake}px) scale(${pop * glow})`,
            }}
          >
            <div style={{width: 82, height: 82, flexShrink: 0, borderRadius: 24, background: isRight ? '#1E9E5A' : ANSWER_COLORS[i % 4], border: `6px solid ${INK}`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: 52}}>
              {isRight ? '✓' : isWrong ? '✗' : String.fromCharCode(65 + i)}
            </div>
            {a}
          </div>
        );
      })}
    </div>
  );
};

const Confetti: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <>
      {new Array(50).fill(0).map((_, i) => {
        const x = 540 + (random('cx' + i) - 0.5) * 1400 * Math.min(1, frame / 12);
        const y = 900 - Math.sin(Math.min(frame, 40) / 25) * 700 * random('cy' + i) + frame * frame * 0.35;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x,
              top: y,
              width: 22,
              height: 34,
              borderRadius: 5,
              background: ANSWER_COLORS[i % 4],
              transform: `rotate(${frame * 12 * (random('cr' + i) - 0.5)}deg)`,
            }}
          />
        );
      })}
    </>
  );
};

const Countdown: React.FC = () => {
  const frame = useCurrentFrame();
  const n = 3 - Math.floor(frame / FPS);
  const local = frame % FPS;
  const s = spring({frame: local, fps: FPS, config: {damping: 8, stiffness: 260}});
  const ring = interpolate(local, [0, FPS], [1, 0]);
  return (
    <div style={{position: 'absolute', left: 70, top: 1310, width: 260, textAlign: 'center'}}>
      <svg width={240} height={240} viewBox="0 0 240 240" style={{position: 'absolute', left: 10, top: 0}}>
        <circle cx={120} cy={120} r={110} fill="#FFD166" stroke={INK} strokeWidth={10} />
        <circle cx={120} cy={120} r={92} fill="none" stroke="#FF6B81" strokeWidth={14} strokeDasharray={`${ring * 578} 578`} transform="rotate(-90 120 120)" strokeLinecap="round" />
      </svg>
      <div style={{position: 'relative', height: 240, display: 'flex', alignItems: 'center', justifyContent: 'center', ...FONT, fontSize: 140, color: INK, transform: `scale(${0.5 + s * 0.5})`}}>{n}</div>
      <div style={{...FONT, fontSize: 46, color: INK, marginTop: 14}}>pause & guess!</div>
      <Audio src={staticFile('sfx/tick.wav')} volume={0.7} />
    </div>
  );
};

/** Finds the question a reveal/countdown refers to (the latest one before it). */
const lastQuestion = (beats: Beat[], idx: number) => {
  for (let i = idx; i >= 0; i--) {
    const b = beats[i];
    if (b.type === 'question') return b;
  }
  return null;
};

const BeatView: React.FC<{beat: Beat; lesson: Lesson; index: number}> = ({beat, lesson, index}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const q = lastQuestion(lesson.beats, index);

  // How Lia acts in this beat
  let mood: PMood = 'happy';
  let talking = false;
  let armUp = false;
  let hop = 0;
  switch (beat.type) {
    case 'hook':
      mood = 'shocked';
      armUp = true;
      break;
    case 'question':
      talking = frame < beat.seconds * fps * 0.6;
      mood = 'neutral';
      armUp = true;
      break;
    case 'countdown':
      mood = 'neutral';
      hop = Math.abs(Math.sin(frame / 5)) * -12;
      break;
    case 'reveal':
      mood = 'happy';
      armUp = true;
      hop = frame < 20 ? -Math.sin((frame / 20) * Math.PI) * 120 : 0;
      break;
    case 'say':
      mood = beat.mood ?? 'neutral';
      talking = mood === 'neutral' || mood === 'happy';
      armUp = index % 2 === 0;
      break;
    case 'timer':
      mood = 'happy';
      break;
    case 'outro':
      mood = 'love';
      armUp = true;
      hop = Math.abs(Math.sin(frame / 6)) * -30;
      break;
  }
  // a quick camera punch on every new beat keeps attention
  const punch = interpolate(frame, [0, 7], [1.05, 1], {extrapolateRight: 'clamp'});
  const liaIn = spring({frame, fps, config: {damping: 14}});

  const sfx =
    beat.type === 'reveal' ? 'ding.wav' : beat.type === 'hook' ? 'whoosh.wav' : beat.type === 'outro' ? 'sparkle.wav' : beat.type === 'countdown' ? null : 'pop.wav';

  return (
    <AbsoluteFill style={{transform: `scale(${punch})`}}>
      <Room theme={lesson.theme ?? ['#FFE9D6', '#FFD3C2']} />
      {sfx && <Audio src={staticFile(`sfx/${sfx}`)} volume={0.55} />}

      {/* teacher */}
      <div style={{position: 'absolute', left: beat.type === 'say' || beat.type === 'hook' ? 230 : 330, bottom: -40, transform: `translateY(${hop + (1 - liaIn) * 40}px)`}}>
        <Lia who="lia" mood={mood} glasses armUp={armUp} talking={talking} height={beat.type === 'say' || beat.type === 'hook' ? 900 : 820} />
      </div>

      {beat.type === 'hook' && (
        <div style={{position: 'absolute', top: 330, left: 50, right: 50}}>
          <PopText text={beat.text} size={104} speed={3} />
        </div>
      )}

      {(beat.type === 'question' || beat.type === 'countdown' || beat.type === 'reveal') && q && (
        <Card>
          {q.label && (
            <div style={{...FONT, fontSize: 44, color: '#FFD166', textAlign: 'center', marginBottom: 12, letterSpacing: 2}}>{q.label}</div>
          )}
          <div style={{...FONT, fontSize: 64, color: 'white', lineHeight: 1.15, textAlign: 'center', marginBottom: 32}}>{q.question}</div>
          <Answers answers={q.answers} correct={q.correct} reveal={beat.type === 'reveal'} />
        </Card>
      )}
      {beat.type === 'countdown' && <Countdown />}
      {beat.type === 'reveal' && q?.correct !== undefined && <Confetti />}

      {beat.type === 'say' && (
        <Card color="white" top={260}>
          {beat.icon && <div style={{textAlign: 'center', fontSize: 130, marginBottom: 10, transform: `scale(${usePop(0, 7)})`}}>{beat.icon}</div>}
          <PopText text={beat.text} size={84} color={INK} accent="#5B4BDB" stroke={false} speed={2} />
        </Card>
      )}

      {beat.type === 'timer' && (
        <>
          <Card color="#2EC4B6" top={260}>
            <PopText text={beat.text} size={68} />
          </Card>
          <div style={{position: 'absolute', left: 60, top: 1330, width: 300, height: 300, borderRadius: '50%', background: 'white', border: `10px solid ${INK}`, display: 'flex', alignItems: 'center', justifyContent: 'center', ...FONT, fontSize: 130, color: INK}}>
            {Math.max(0, Math.ceil(beat.seconds - frame / fps))}
          </div>
        </>
      )}

      {beat.type === 'outro' && (
        <div style={{position: 'absolute', top: 380, left: 50, right: 50}}>
          <PopText text={beat.text} size={92} speed={3} />
        </div>
      )}

      {/* progress dots: viewers see how far along they are */}
      <div style={{position: 'absolute', top: 130, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 14}}>
        {lesson.beats.map((_, i) => (
          <div key={i} style={{width: i === index ? 46 : 18, height: 18, borderRadius: 9, background: i <= index ? INK : 'rgba(46,35,64,0.25)'}} />
        ))}
      </div>
    </AbsoluteFill>
  );
};

export const LessonVideo: React.FC<{lesson: Lesson}> = ({lesson}) => {
  let from = 0;
  return (
    <AbsoluteFill>
      <Audio src={staticFile('music.wav')} volume={0.22} loop />
      {lesson.beats.map((b, i) => {
        const d = beatFrames(b);
        const el = (
          <Sequence key={i} from={from} durationInFrames={d}>
            <BeatView beat={b} lesson={lesson} index={i} />
          </Sequence>
        );
        from += d;
        return el;
      })}
    </AbsoluteFill>
  );
};
