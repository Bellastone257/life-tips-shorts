import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {Lia} from './lesson/Lia';

loadFont({family: 'Fredoka', url: staticFile('fonts/Fredoka-Bold.ttf'), weight: '700'});
const INK = '#2E2340';

export const Avatar: React.FC = () => (
  <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 40%, #8E7CFF, #5B4BDB)', alignItems: 'center'}}>
    <div style={{position: "absolute", top: 110}}>
      <Lia who="lia" mood="happy" glasses height={1150} />
    </div>
  </AbsoluteFill>
);

export const Banner: React.FC = () => (
  <AbsoluteFill style={{background: 'linear-gradient(90deg, #FFE9D6, #FFD3C2)'}}>
    {/* YouTube safe area is the centre 1546x423 */}
    <div style={{position: 'absolute', left: 507, top: 509, width: 1546, height: 423, display: 'flex', alignItems: 'center', gap: 50}}>
      <div style={{width: 330, height: 423, overflow: 'hidden', position: 'relative', flexShrink: 0}}>
        <div style={{position: 'absolute', left: 0, top: 10}}><Lia who="lia" mood="happy" glasses armUp height={760} /></div>
      </div>
      <div style={{fontFamily: 'Fredoka', fontWeight: 700, color: INK}}>
        <div style={{fontSize: 92, lineHeight: 1.05}}>A new <span style={{color: '#5B4BDB'}}>brain trick</span><br />every day 🧠</div>
        <div style={{fontSize: 46, marginTop: 18, color: '#6B5A7E'}}>Psychology & life tips in 30 seconds · backed by real studies</div>
      </div>
    </div>
  </AbsoluteFill>
);

/** Transparent Lia picture for the PDF product. */
export const LiaSticker: React.FC<{mood: 'happy' | 'love' | 'sad' | 'shocked' | 'neutral'; armUp?: boolean}> = ({mood, armUp}) => (
  <AbsoluteFill style={{alignItems: 'center', justifyContent: 'flex-end'}}>
    <Lia who="lia" mood={mood} glasses armUp={armUp} height={980} />
  </AbsoluteFill>
);
