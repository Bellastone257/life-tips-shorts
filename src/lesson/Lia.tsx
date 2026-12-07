import React from 'react';
import {useCurrentFrame} from 'remotion';

export type PMood = 'happy' | 'love' | 'sad' | 'crying' | 'shocked' | 'angry' | 'neutral';
export type Who = 'leo' | 'lia';

const INK = '#3A2A33';
const SKIN = '#FFD9C2';
const SKIN_SHADE = '#F4BFA4';

const look = {
  leo: {hair: '#5A3A28', hairHi: '#7A5238', iris: '#6B4428', top: '#6FBF8E', topShade: '#559F73', bottom: '#4A5A80'},
  lia: {hair: '#A8462F', hairHi: '#C9634A', iris: '#4E7A3A', top: '#6FA8DC', topShade: '#5089BD', bottom: '#6FA8DC'},
};

/** Chibi storybook character. viewBox 400x720, feet at y≈700. */
export const Lia: React.FC<{who: Who; mood: PMood; flip?: boolean; armUp?: boolean; glasses?: boolean; talking?: boolean; height?: number}> = ({
  who,
  mood,
  flip = false,
  armUp = false,
  glasses = false,
  talking = false,
  height = 900,
}) => {
  const frame = useCurrentFrame();
  const c = look[who];
  const breathe = Math.sin(frame / 14) * 4;
  const blink = frame % 110 > 105 ? 0.12 : 1;
  const girl = who === 'lia';

  const eye = (cx: number) => {
    if (mood === 'happy' || mood === 'love') {
      return <path d={`M ${cx - 24} 262 Q ${cx} 232 ${cx + 24} 262`} stroke={INK} strokeWidth={9} strokeLinecap="round" fill="none" />;
    }
    const sadLid = mood === 'sad' || mood === 'crying';
    return (
      <g transform={`translate(${cx} 255) scale(1 ${blink * (mood === 'shocked' ? 1.15 : 1)})`}>
        <ellipse rx={25} ry={32} fill="white" stroke={INK} strokeWidth={5} />
        <ellipse cy={4} rx={19} ry={25} fill={c.iris} />
        <ellipse cy={6} rx={10} ry={14} fill={INK} />
        <circle cx={-7} cy={-8} r={8} fill="white" />
        <circle cx={8} cy={14} r={4} fill="white" opacity={0.85} />
        {sadLid && <path d="M -28 -26 L 28 -14 L 28 -40 L -28 -40 Z" fill={SKIN} />}
        {mood === 'angry' && <path d="M -28 -14 L 28 -26 L 28 -40 L -28 -40 Z" fill={SKIN} />}
        {girl && (
          <g stroke={INK} strokeWidth={4} strokeLinecap="round">
            <line x1={18} y1={-26} x2={30} y2={-36} />
            <line x1={24} y1={-18} x2={36} y2={-24} />
          </g>
        )}
      </g>
    );
  };

  const brows = (() => {
    if (mood === 'sad' || mood === 'crying')
      return (
        <g stroke={c.hair} strokeWidth={8} strokeLinecap="round">
          <line x1={128} y1={212} x2={166} y2={200} />
          <line x1={272} y1={212} x2={234} y2={200} />
        </g>
      );
    if (mood === 'angry')
      return (
        <g stroke={c.hair} strokeWidth={9} strokeLinecap="round">
          <line x1={128} y1={198} x2={168} y2={214} />
          <line x1={272} y1={198} x2={232} y2={214} />
        </g>
      );
    return (
      <g stroke={c.hair} strokeWidth={7} strokeLinecap="round" fill="none">
        <path d="M 128 206 Q 147 196 166 204" />
        <path d="M 234 204 Q 253 196 272 206" />
      </g>
    );
  })();

  const mouth = (() => {
    if (talking && Math.floor(frame / 4) % 3 !== 2) {
      const open = 8 + Math.abs(Math.sin(frame / 2.3)) * 14;
      return <ellipse cx={200} cy={322} rx={16} ry={open} fill="#B5485E" stroke={INK} strokeWidth={4} />;
    }
    switch (mood) {
      case 'happy':
      case 'love':
        return <path d="M 180 312 Q 200 340 220 312 Z" fill="#B5485E" stroke={INK} strokeWidth={4} strokeLinejoin="round" />;
      case 'sad':
        return <path d="M 184 326 Q 200 312 216 326" stroke={INK} strokeWidth={6} strokeLinecap="round" fill="none" />;
      case 'crying':
        return <path d={`M 178 330 Q 200 ${300 + Math.sin(frame / 3) * 3} 222 330 Z`} fill="#B5485E" stroke={INK} strokeWidth={4} />;
      case 'shocked':
        return <ellipse cx={200} cy={322} rx={12} ry={16} fill="#B5485E" stroke={INK} strokeWidth={4} />;
      case 'angry':
        return <path d="M 184 324 L 216 320" stroke={INK} strokeWidth={6} strokeLinecap="round" />;
      default:
        return <path d="M 188 318 Q 200 326 212 318" stroke={INK} strokeWidth={6} strokeLinecap="round" fill="none" />;
    }
  })();

  const tears =
    mood === 'crying' || mood === 'sad'
      ? [147, 253].map((x, i) => {
          const t = ((frame + i * 12) % 36) / 36;
          return <ellipse key={x} cx={x + (i ? 4 : -4)} cy={290 + t * 70} rx={7} ry={11} fill="#8FD3FF" stroke="#5AAEE0" strokeWidth={2} opacity={1 - t * 0.7} />;
        })
      : null;

  return (
    <svg width={(height * 400) / 720} height={height} viewBox="0 0 400 720" style={{overflow: 'visible', transform: flip ? 'scaleX(-1)' : undefined}}>
      <ellipse cx={200} cy={704} rx={110} ry={14} fill="black" opacity={0.15} />
      {/* back hair (girl) */}
      {girl && <path d="M 62 230 C 50 380, 70 470, 110 500 L 290 500 C 330 470, 350 380, 338 230 Z" fill={c.hair} stroke={INK} strokeWidth={6} />}
      <g transform={`translate(0 ${breathe * 0.3})`}>
        {/* legs */}
        <rect x={160} y={600} width={34} height={92} rx={14} fill={girl ? SKIN : c.bottom} stroke={INK} strokeWidth={6} />
        <rect x={206} y={600} width={34} height={92} rx={14} fill={girl ? SKIN : c.bottom} stroke={INK} strokeWidth={6} />
        <ellipse cx={172} cy={694} rx={26} ry={13} fill="#7A4A3A" stroke={INK} strokeWidth={5} />
        <ellipse cx={228} cy={694} rx={26} ry={13} fill="#7A4A3A" stroke={INK} strokeWidth={5} />
        {/* body */}
        {girl ? (
          <path d="M 150 400 Q 200 384 250 400 L 286 618 Q 200 640 114 618 Z" fill={c.top} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        ) : (
          <>
            <rect x={150} y={540} width={100} height={76} rx={18} fill={c.bottom} stroke={INK} strokeWidth={6} />
            <path d="M 146 404 Q 200 386 254 404 L 262 560 Q 200 574 138 560 Z" fill={c.top} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          </>
        )}
        <path d="M 176 396 Q 200 420 224 396" fill={girl ? 'white' : c.topShade} stroke={INK} strokeWidth={5} />
        {/* arms */}
        <path d={`M 152 420 Q 112 470 ${armUp ? '96 380' : '118 540'}`} stroke={INK} strokeWidth={30} strokeLinecap="round" fill="none" />
        <path d={`M 152 420 Q 112 470 ${armUp ? '96 380' : '118 540'}`} stroke={c.top} strokeWidth={20} strokeLinecap="round" fill="none" />
        <circle cx={armUp ? 96 : 118} cy={armUp ? 376 : 546} r={15} fill={SKIN} stroke={INK} strokeWidth={5} />
        <path d="M 248 420 Q 288 470 282 540" stroke={INK} strokeWidth={30} strokeLinecap="round" fill="none" />
        <path d="M 248 420 Q 288 470 282 540" stroke={c.top} strokeWidth={20} strokeLinecap="round" fill="none" />
        <circle cx={282} cy={546} r={15} fill={SKIN} stroke={INK} strokeWidth={5} />
      </g>
      {/* head */}
      <g transform={`translate(0 ${breathe * 0.6}) rotate(${mood === 'sad' ? 4 : 0} 200 380)`}>
        <rect x={182} y={350} width={36} height={44} fill={SKIN_SHADE} stroke={INK} strokeWidth={5} />
        <ellipse cx={58} cy={262} rx={22} ry={28} fill={SKIN} stroke={INK} strokeWidth={5} />
        <ellipse cx={342} cy={262} rx={22} ry={28} fill={SKIN} stroke={INK} strokeWidth={5} />
        <path d="M 200 90 C 300 90 345 160 345 245 C 345 330 285 375 200 375 C 115 375 55 330 55 245 C 55 160 100 90 200 90 Z" fill={SKIN} stroke={INK} strokeWidth={6} />
        {/* hair */}
        {girl ? (
          <>
            <path d="M 52 250 C 40 120, 140 60, 220 70 C 310 78, 362 150, 348 250 C 330 190, 300 170, 270 150 C 250 190, 190 200, 150 160 C 130 190, 90 200, 52 250 Z" fill={c.hair} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
            <path d="M 150 100 C 190 86, 240 88, 270 104" stroke={c.hairHi} strokeWidth={10} strokeLinecap="round" fill="none" />
            {/* flower */}
            <g transform="translate(318 150)">
              {[0, 72, 144, 216, 288].map((r) => (
                <ellipse key={r} cx={0} cy={-16} rx={12} ry={16} fill="#F7A1C4" stroke={INK} strokeWidth={4} transform={`rotate(${r})`} />
              ))}
              <circle r={9} fill="#FFD95A" stroke={INK} strokeWidth={4} />
            </g>
          </>
        ) : (
          <>
            <path d="M 50 230 C 40 120, 130 62, 210 66 C 300 70, 360 130, 350 232 L 330 180 L 312 210 L 296 160 L 262 196 L 250 150 L 206 190 L 188 146 L 148 192 L 140 150 L 100 200 L 92 168 Z" fill={c.hair} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
            <path d="M 196 66 C 200 40, 220 30, 236 34 C 224 44, 218 56, 222 68" fill={c.hair} stroke={INK} strokeWidth={5} />
            <path d="M 140 100 C 180 84, 230 84, 266 100" stroke={c.hairHi} strokeWidth={10} strokeLinecap="round" fill="none" />
          </>
        )}
        {brows}
        {eye(147)}
        {eye(253)}
        <ellipse cx={118} cy={300} rx={24} ry={14} fill="#FF9AA8" opacity={mood === 'love' ? 0.85 : 0.5} />
        <ellipse cx={282} cy={300} rx={24} ry={14} fill="#FF9AA8" opacity={mood === 'love' ? 0.85 : 0.5} />
        <path d="M 196 290 Q 200 296 204 290" stroke={SKIN_SHADE} strokeWidth={5} strokeLinecap="round" fill="none" />
        {glasses && (
          <g fill="rgba(255,255,255,0.18)" stroke={INK} strokeWidth={7}>
            <circle cx={147} cy={258} r={40} />
            <circle cx={253} cy={258} r={40} />
            <path d="M 187 254 Q 200 244 213 254" fill="none" />
          </g>
        )}
        {mouth}
        {tears}
      </g>
    </svg>
  );
};
