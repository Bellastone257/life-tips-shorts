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
import {Mochi} from './Mochi';
import {Props} from './Props';
import type {Action, Episode, Scene} from './types';

const fontFamily = 'Fredoka';
loadFont({family: fontFamily, url: staticFile('fonts/Fredoka-Bold.ttf'), weight: '700'});

const sfxFor = (s: Scene): string => {
  if (s.mood === 'shocked') return 'boing.wav';
  if (s.mood === 'love' || s.prop === 'sparkles' || s.prop === 'stars') return 'sparkle.wav';
  if (s.action === 'fall' || s.action === 'spin') return 'whoosh.wav';
  return 'pop.wav';
};

/** Big bouncy caption, words pop in one at a time. */
const Caption: React.FC<{text: string}> = ({text}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const words = text.split(' ');
  return (
    <div
      style={{
        position: 'absolute',
        top: 250,
        left: 60,
        right: 60,
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        
        fontFamily: `${fontFamily}, "Noto Color Emoji", sans-serif`,
        fontWeight: 700,
        fontSize: 104,
        lineHeight: 1.12,
        textAlign: 'center',
      }}
    >
      {words.map((w, i) => {
        const delay = i * 3;
        const s = spring({frame: frame - delay, fps, config: {damping: 9, stiffness: 220}});
        const highlight = w === w.toUpperCase() && /[A-Z]/.test(w);
        return (
          <span
            key={i}
            style={{
              display: 'inline-block',
              margin: '0 22px',
              transform: `scale(${s}) rotate(${(random(text + i) - 0.5) * 6}deg)`,
              color: highlight ? '#FFD23F' : 'white',
              WebkitTextStroke: '14px #2B2233',
              paintOrder: 'stroke fill',
              textShadow: '0 10px 0 rgba(43,34,51,0.35)',
            }}
          >
            {w}
          </span>
        );
      })}
    </div>
  );
};

const actionTransform = (action: Action, frame: number, fps: number): string => {
  const enter = spring({frame, fps, config: {damping: 8, stiffness: 180}});
  const idle = Math.sin(frame / 6);
  // gentle squash & stretch while idle
  let sx = 1 + idle * 0.04;
  let sy = 1 - idle * 0.04;
  let tx = 0;
  let ty = 0;
  let rot = 0;
  let scale = interpolate(enter, [0, 1], [0.6, 1]);
  switch (action) {
    case 'jump': {
      const t = (frame % 24) / 24;
      ty = -Math.sin(t * Math.PI) * 260;
      sy = t < 0.1 || t > 0.9 ? 0.82 : 1.08;
      sx = 2 - sy;
      break;
    }
    case 'shake':
      tx = Math.sin(frame * 2.2) * 22;
      rot = Math.sin(frame * 2.2) * 4;
      break;
    case 'spin':
      rot = interpolate(frame, [0, 18], [0, 360], {extrapolateRight: 'clamp'});
      break;
    case 'wiggle':
      rot = Math.sin(frame / 3) * 10;
      break;
    case 'shrink':
      scale *= interpolate(frame, [0, 20], [1, 0.55], {extrapolateRight: 'clamp'});
      break;
    case 'zoom':
      scale *= interpolate(frame, [0, 15], [1, 1.45], {extrapolateRight: 'clamp'});
      ty = 120;
      break;
    case 'fall':
      ty = interpolate(frame, [0, 10], [-900, 0], {extrapolateRight: 'clamp'});
      sy = frame > 9 && frame < 16 ? 0.7 : sy;
      sx = 2 - sy;
      break;
  }
  return `translate(${tx}px, ${ty}px) rotate(${rot}deg) scale(${scale * sx}, ${scale * sy})`;
};

const SceneView: React.FC<{scene: Scene; fallbackBg: [string, string]}> = ({scene, fallbackBg}) => {
  const frame = useCurrentFrame();
  const {fps, width} = useVideoConfig();
  const [a, b] = scene.bg ?? fallbackBg;
  // camera punch-in on every cut keeps the eye busy
  const punch = interpolate(frame, [0, 6], [1.08, 1], {extrapolateRight: 'clamp'});
  const shake = scene.mood === 'shocked' && frame < 10 ? Math.sin(frame * 3) * 14 : 0;
  return (
    <AbsoluteFill style={{background: `radial-gradient(circle at 50% 60%, ${b}, ${a})`, transform: `scale(${punch}) translateX(${shake}px)`}}>
      {/* soft floating bubbles */}
      {new Array(8).fill(0).map((_, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: random('bx' + i) * width,
            top: 1920 - ((random('by' + i) * 1920 + frame * (1 + i * 0.3)) % 2100),
            width: 60 + i * 18,
            height: 60 + i * 18,
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.28)',
          }}
        />
      ))}
      <Props prop={scene.prop ?? 'none'} />
      <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 330}}>
        <div style={{transform: actionTransform(scene.action ?? 'idle', frame, fps), transformOrigin: '50% 100%'}}>
          <Mochi mood={scene.mood} size={640} />
        </div>
      </AbsoluteFill>
      <Caption text={scene.text} />
      <Audio src={staticFile(`sfx/${sfxFor(scene)}`)} volume={0.6} />
    </AbsoluteFill>
  );
};

export const EpisodeVideo: React.FC<{episode: Episode}> = ({episode}) => {
  const {fps} = useVideoConfig();
  let from = 0;
  return (
    <AbsoluteFill style={{background: episode.bg[0]}}>
      <Audio src={staticFile('music.wav')} volume={0.35} loop />
      {episode.scenes.map((s, i) => {
        const dur = Math.round(s.seconds * fps);
        const el = (
          <Sequence key={i} from={from} durationInFrames={dur}>
            <SceneView scene={s} fallbackBg={episode.bg} />
          </Sequence>
        );
        from += dur;
        return el;
      })}
    </AbsoluteFill>
  );
};
