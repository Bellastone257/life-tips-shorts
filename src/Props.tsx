import React from 'react';
import {interpolate, random, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Prop} from './types';

const Heart: React.FC<{s: number; c?: string}> = ({s, c = '#FF4F86'}) => (
  <svg width={s} height={s} viewBox="-50 -50 100 100">
    <path d="M0 35 C -70 -10, -40 -60, 0 -25 C 40 -60, 70 -10, 0 35 Z" fill={c} stroke="#2B2233" strokeWidth={6} />
  </svg>
);
const Star: React.FC<{s: number; c?: string}> = ({s, c = '#FFD23F'}) => (
  <svg width={s} height={s} viewBox="-50 -50 100 100">
    <path d="M0 -45 L13 -14 L45 -12 L20 9 L28 42 L0 24 L-28 42 L-20 9 L-45 -12 L-13 -14 Z" fill={c} stroke="#2B2233" strokeWidth={6} strokeLinejoin="round" />
  </svg>
);
const Flake: React.FC<{s: number}> = ({s}) => (
  <svg width={s} height={s} viewBox="-50 -50 100 100">
    {[0, 60, 120].map((r) => (
      <g key={r} transform={`rotate(${r})`} stroke="white" strokeWidth={8} strokeLinecap="round">
        <line x1={0} y1={-42} x2={0} y2={42} />
        <line x1={0} y1={-26} x2={-12} y2={-36} />
        <line x1={0} y1={-26} x2={12} y2={-36} />
        <line x1={0} y1={26} x2={-12} y2={36} />
        <line x1={0} y1={26} x2={12} y2={36} />
      </g>
    ))}
  </svg>
);
const Drop: React.FC<{s: number}> = ({s}) => (
  <svg width={s} height={s} viewBox="-50 -50 100 100">
    <path d="M0 -45 C 20 -10, 35 10, 35 22 C 35 42, -35 42, -35 22 C -35 10, -20 -10, 0 -45 Z" fill="#7EC8FF" stroke="#2B2233" strokeWidth={6} />
  </svg>
);
const Cookie: React.FC<{s: number}> = ({s}) => (
  <svg width={s} height={s} viewBox="-50 -50 100 100">
    <circle r={44} fill="#E9A65B" stroke="#2B2233" strokeWidth={6} />
    {[[-15, -18], [18, -10], [-4, 14], [20, 22], [-24, 16]].map(([x, y], i) => (
      <ellipse key={i} cx={x} cy={y} rx={7} ry={6} fill="#5B3A1E" />
    ))}
  </svg>
);

/** Ambient particles that fill the screen for a scene. */
export const Props: React.FC<{prop: Prop}> = ({prop}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  if (prop === 'none') return null;

  if (prop === 'cookie') {
    const y = interpolate(frame, [0, 12], [-300, 520], {extrapolateRight: 'clamp'});
    const bob = Math.sin(frame / 6) * 12;
    return (
      <div style={{position: 'absolute', left: width / 2 - 110, top: y + bob, transform: `rotate(${frame * 3}deg)`}}>
        <Cookie s={220} />
      </div>
    );
  }

  if (prop === 'zzz') {
    return (
      <>
        {[0, 1, 2].map((i) => {
          const t = ((frame + i * 15) % 45) / 45;
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: width / 2 + 180 + t * 120,
                top: 760 - t * 260,
                fontSize: 70 + i * 20,
                fontWeight: 900,
                color: '#6C5CE7',
                opacity: interpolate(t, [0, 0.2, 0.8, 1], [0, 1, 1, 0]),
                fontFamily: 'Fredoka, sans-serif',
              }}
            >
              Z
            </div>
          );
        })}
      </>
    );
  }

  const count = prop === 'confetti' ? 40 : 18;
  return (
    <>
      {new Array(count).fill(0).map((_, i) => {
        const seed = `${prop}-${i}`;
        const x = random(seed + 'x') * width;
        const speed = 4 + random(seed + 's') * 8;
        const size = 50 + random(seed + 'z') * 70;
        const start = random(seed + 'y') * height;
        const rising = prop === 'hearts' || prop === 'sparkles';
        const y = rising
          ? height - ((start + frame * speed) % (height + 200))
          : ((start + frame * speed) % (height + 200)) - 200;
        const sway = Math.sin((frame + i * 10) / 15) * 30;
        const rot = prop === 'rain' ? 0 : frame * (random(seed + 'r') - 0.5) * 8;
        let el: React.ReactNode;
        if (prop === 'hearts') el = <Heart s={size} />;
        else if (prop === 'stars' || prop === 'sparkles') el = <Star s={prop === 'sparkles' ? size * 0.6 : size} />;
        else if (prop === 'snow') el = <Flake s={size} />;
        else if (prop === 'rain') el = <Drop s={size * 0.7} />;
        else {
          const colors = ['#FF4F86', '#FFD23F', '#6C5CE7', '#00C2A8', '#FF8A3D'];
          el = <div style={{width: size * 0.4, height: size * 0.6, background: colors[i % colors.length], borderRadius: 6}} />;
        }
        return (
          <div key={i} style={{position: 'absolute', left: x + sway, top: y, transform: `rotate(${rot}deg)`, opacity: 0.9}}>
            {el}
          </div>
        );
      })}
    </>
  );
};
