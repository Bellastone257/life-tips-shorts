import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import type {Mood} from './types';

// Mochi: an original round marshmallow creature. Drawn entirely in SVG.
export const Mochi: React.FC<{mood: Mood; size?: number; color?: string}> = ({
  mood,
  size = 560,
  color = '#FFF1F5',
}) => {
  const frame = useCurrentFrame();

  // Blink every ~3s for 4 frames (never while sleepy: eyes already closed)
  const blinkPhase = frame % 95;
  const blink = blinkPhase > 90 ? 0.1 : 1;

  // Pupils drift a bit so it always feels alive
  const look = Math.sin(frame / 22) * 6;

  const eyeOpen = mood === 'sleepy' ? 0.08 : mood === 'shocked' ? 1.25 * blink : blink;
  const eyeR = mood === 'shocked' ? 38 : mood === 'love' ? 0 : 34;

  const Eye: React.FC<{cx: number}> = ({cx}) => {
    if (mood === 'love') {
      const s = 1 + Math.sin(frame / 4) * 0.12;
      return (
        <g transform={`translate(${cx} 255) scale(${s})`}>
          <path d="M0 18 C -40 -10, -22 -42, 0 -20 C 22 -42, 40 -10, 0 18 Z" fill="#FF4F86" />
          <ellipse cx={-10} cy={-16} rx={7} ry={5} fill="white" opacity={0.9} />
        </g>
      );
    }
    if (mood === 'happy' || mood === 'proud') {
      // ^ ^ happy eyes
      return (
        <path
          d={`M ${cx - 30} 265 Q ${cx} 222 ${cx + 30} 265`}
          stroke="#2B2233"
          strokeWidth={14}
          strokeLinecap="round"
          fill="none"
        />
      );
    }
    return (
      <g transform={`translate(${cx} 255) scale(1 ${eyeOpen})`}>
        <ellipse rx={eyeR} ry={eyeR * 1.15} fill="#2B2233" />
        <circle cx={-10 + look * 0.5} cy={-14} r={12} fill="white" />
        <circle cx={12 + look * 0.5} cy={12} r={6} fill="white" opacity={0.8} />
      </g>
    );
  };

  const mouth = (() => {
    switch (mood) {
      case 'shocked':
        return <ellipse cx={256} cy={340} rx={26} ry={34 + Math.sin(frame / 2) * 4} fill="#5A2338" />;
      case 'sad':
        return <path d="M 226 352 Q 256 322 286 352" stroke="#2B2233" strokeWidth={10} strokeLinecap="round" fill="none" />;
      case 'sleepy':
        return <ellipse cx={256} cy={338} rx={12} ry={10 + Math.sin(frame / 12) * 4} fill="#5A2338" />;
      case 'determined':
        return <path d="M 230 338 L 282 338" stroke="#2B2233" strokeWidth={10} strokeLinecap="round" />;
      case 'curious':
        return <circle cx={262} cy={340} r={11} fill="#5A2338" />;
      default:
        return (
          <g>
            <path d="M 222 322 Q 256 380 290 322 Z" fill="#5A2338" />
            <ellipse cx={256} cy={350} rx={16} ry={9} fill="#FF7FA5" />
          </g>
        );
    }
  })();

  const tear =
    mood === 'sad' ? (
      <ellipse
        cx={186}
        cy={interpolate(frame % 30, [0, 30], [290, 380])}
        rx={9}
        ry={13}
        fill="#7EC8FF"
        opacity={interpolate(frame % 30, [0, 20, 30], [1, 1, 0])}
      />
    ) : null;

  const brows =
    mood === 'determined' ? (
      <g stroke="#2B2233" strokeWidth={11} strokeLinecap="round">
        <line x1={150} y1={192} x2={210} y2={212} />
        <line x1={362} y1={192} x2={302} y2={212} />
      </g>
    ) : mood === 'sad' ? (
      <g stroke="#2B2233" strokeWidth={9} strokeLinecap="round">
        <line x1={152} y1={212} x2={208} y2={196} />
        <line x1={360} y1={212} x2={304} y2={196} />
      </g>
    ) : null;

  const armWave = Math.sin(frame / 5) * (mood === 'happy' || mood === 'love' || mood === 'proud' ? 18 : 6);

  return (
    <svg width={size} height={size} viewBox="0 0 512 512" style={{overflow: 'visible'}}>
      <defs>
        <radialGradient id="body" cx="40%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor={color} />
          <stop offset="100%" stopColor="#FFC9DA" />
        </radialGradient>
      </defs>
      {/* shadow */}
      <ellipse cx={256} cy={492} rx={170} ry={18} fill="black" opacity={0.12} />
      {/* feet */}
      <ellipse cx={190} cy={470} rx={42} ry={24} fill="#FFC9DA" stroke="#2B2233" strokeWidth={8} />
      <ellipse cx={322} cy={470} rx={42} ry={24} fill="#FFC9DA" stroke="#2B2233" strokeWidth={8} />
      {/* arms */}
      <g transform={`rotate(${-armWave} 80 320)`}>
        <ellipse cx={62} cy={318} rx={40} ry={26} fill="#FFE3EC" stroke="#2B2233" strokeWidth={8} />
      </g>
      <g transform={`rotate(${armWave} 432 320)`}>
        <ellipse cx={450} cy={318} rx={40} ry={26} fill="#FFE3EC" stroke="#2B2233" strokeWidth={8} />
      </g>
      {/* body */}
      <path
        d="M 256 60 C 410 60 470 200 470 320 C 470 430 380 478 256 478 C 132 478 42 430 42 320 C 42 200 102 60 256 60 Z"
        fill="url(#body)"
        stroke="#2B2233"
        strokeWidth={10}
      />
      {/* little sprout on top */}
      <path d="M 256 62 C 250 30 230 18 214 22 C 222 44 240 56 256 62" fill="#8EE3A1" stroke="#2B2233" strokeWidth={7} />
      <path d="M 256 62 C 266 26 290 16 306 22 C 296 46 276 58 256 62" fill="#8EE3A1" stroke="#2B2233" strokeWidth={7} />
      {/* shine */}
      <ellipse cx={170} cy={140} rx={46} ry={26} fill="white" opacity={0.7} transform="rotate(-25 170 140)" />
      {brows}
      <Eye cx={180} />
      <Eye cx={332} />
      {/* blush */}
      <ellipse cx={140} cy={318} rx={34} ry={20} fill="#FF8FB1" opacity={mood === 'love' || mood === 'shocked' ? 0.85 : 0.55} />
      <ellipse cx={372} cy={318} rx={34} ry={20} fill="#FF8FB1" opacity={mood === 'love' || mood === 'shocked' ? 0.85 : 0.55} />
      {mouth}
      {tear}
    </svg>
  );
};
