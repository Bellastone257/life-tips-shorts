import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont} from '@remotion/fonts';

loadFont({family: 'Fredoka', url: staticFile('fonts/Fredoka-Bold.ttf'), weight: '700'});

export type Product = {emoji: string; name: string; price: string; bg: string};
export type AdProps = {
  hook: string; // first 2.5s, CAPS words highlighted
  store: string; // store name
  slug: string; // supersto.re/<slug>
  category: string; // under the store name
  email: string;
  products: Product[]; // 4
  customer: string;
  order: string; // e.g. "1× Dress Flora (M)"
  total: string;
  steps?: [string, string, string, string, string]; // captions of the 5 phases
};

export const AD_SECONDS = 24;
const F = (s: number) => Math.round(s * 30);
// Phase start times in seconds
const T = {signin: 2.5, products: 6, share: 10.5, tap: 13.5, whatsapp: 16.5, end: 21};
const GREEN = '#0E7C5A';
const WA = '#075E54';
const INK = '#1B1B1F';
const FONT: React.CSSProperties = {fontFamily: 'Fredoka, "Noto Color Emoji", sans-serif', fontWeight: 700};

const usePop = (at: number, damping = 12) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return spring({frame: frame - at, fps, config: {damping, stiffness: 200}});
};

const isCaps = (w: string) => w.replace(/[^A-Za-z]/g, '').length > 1 && w === w.toUpperCase();

const Caption: React.FC<{text: string; big?: boolean}> = ({text, big}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <div style={{position: 'absolute', top: 110, left: 50, right: 50, height: 330, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
      <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', ...FONT, fontSize: big ? 92 : 78, lineHeight: 1.12, textAlign: 'center'}}>
        {text.split(' ').map((w, i) => {
          const s = spring({frame: frame - i * 2, fps, config: {damping: 12, stiffness: 240}});
          return (
            <span key={i} style={{display: 'inline-block', margin: '0 14px', transform: `scale(${s})`, color: isCaps(w) ? '#FFD23F' : 'white', WebkitTextStroke: `12px ${INK}`, paintOrder: 'stroke fill'}}>
              {w}
            </span>
          );
        })}
      </div>
    </div>
  );
};

const Tap: React.FC<{x: number; y: number; at: number}> = ({x, y, at}) => {
  const frame = useCurrentFrame();
  const t = frame - at;
  if (t < -12 || t > 18) return null;
  const move = interpolate(t, [-12, 0], [60, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const ring = interpolate(t, [0, 14], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <>
      <div style={{position: 'absolute', left: x - 40 * (1 + ring), top: y - 40 * (1 + ring), width: 80 * (1 + ring), height: 80 * (1 + ring), borderRadius: '50%', border: '6px solid rgba(0,0,0,0.35)', opacity: t >= 0 ? 1 - ring : 0}} />
      <div style={{position: 'absolute', left: x - 34 + move, top: y - 34 + move, width: 68, height: 68, borderRadius: '50%', background: 'rgba(30,30,30,0.35)', border: '4px solid white'}} />
    </>
  );
};

/** The store page as a customer sees it. */
const StorePage: React.FC<{p: AdProps; reveal?: number; appearAt?: number; highlightLink?: boolean; pressed?: boolean}> = ({p, reveal = 99, appearAt, highlightLink, pressed}) => {
  const frame = useCurrentFrame();
  return (
    <div style={{position: 'absolute', inset: 0, background: '#FAF8F3', ...FONT}}>
      <div style={{margin: '70px 30px 0', height: 62, borderRadius: 31, background: highlightLink ? '#FFE58A' : '#ECEAE4', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, color: '#555', transform: highlightLink ? `scale(${1 + 0.04 * Math.sin(frame / 3)})` : undefined}}>
        🔒 supersto.re/{p.slug}
      </div>
      <div style={{display: 'flex', alignItems: 'center', gap: 18, margin: '34px 36px 24px'}}>
        <div style={{width: 76, height: 76, borderRadius: 38, background: '#FFD9D2', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 38, color: '#C2410C'}}>{p.store[0]}</div>
        <div>
          <div style={{fontSize: 38, color: INK}}>{p.store}</div>
          <div style={{fontSize: 24, color: '#8A8A8A'}}>{p.category}</div>
        </div>
      </div>
      <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 22, margin: '0 30px'}}>
        {p.products.slice(0, 4).map((pr, i) => (
          <ProductCard key={i} pr={pr} show={i < reveal} appearAt={appearAt ? appearAt + i * 22 : -999} />
        ))}
      </div>
      <div style={{position: 'absolute', left: 40, right: 40, bottom: 60, height: 96, borderRadius: 48, background: '#25D366', color: 'white', fontSize: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${pressed ? 0.94 : 1})`, boxShadow: '0 10px 30px rgba(37,211,102,0.45)'}}>
        💬 Order on WhatsApp
      </div>
    </div>
  );
};

const ProductCard: React.FC<{pr: Product; show: boolean; appearAt: number}> = ({pr, show, appearAt}) => {
  const s = usePop(appearAt);
  return (
    <div style={{borderRadius: 26, background: 'white', overflow: 'hidden', boxShadow: '0 6px 18px rgba(0,0,0,0.07)', opacity: show ? 1 : 0, transform: show ? `scale(${0.4 + 0.6 * s})` : 'scale(0.4)'}}>
      <div style={{height: 220, background: pr.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 120}}>{pr.emoji}</div>
      <div style={{padding: '14px 18px 18px'}}>
        <div style={{fontSize: 28, color: INK}}>{pr.name}</div>
        <div style={{fontSize: 28, color: GREEN}}>{pr.price}</div>
      </div>
    </div>
  );
};

const SignIn: React.FC<{p: AdProps}> = ({p}) => {
  const frame = useCurrentFrame();
  const chars = Math.floor(interpolate(frame, [10, 55], [0, p.email.length], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
  const pressed = frame > 78 && frame < 88;
  return (
    <div style={{position: 'absolute', inset: 0, background: '#FAF8F3', ...FONT, display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 230}}>
      <div style={{width: 120, height: 120, borderRadius: 60, background: GREEN, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 64}}>🛍️</div>
      <div style={{fontSize: 46, color: INK, marginTop: 30}}>Superstore</div>
      <div style={{fontSize: 30, color: '#777', marginTop: 10}}>Create your free store</div>
      <div style={{marginTop: 60, width: 480, height: 90, borderRadius: 22, border: '3px solid #DDD', background: 'white', display: 'flex', alignItems: 'center', padding: '0 28px', fontSize: 32, color: INK}}>
        {p.email.slice(0, chars)}
        <span style={{opacity: frame % 20 < 10 ? 1 : 0, color: GREEN}}>|</span>
      </div>
      <div style={{marginTop: 30, width: 480, height: 90, borderRadius: 45, background: GREEN, color: 'white', fontSize: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${pressed ? 0.94 : 1})`}}>Continue</div>
      <Tap x={311} y={655} at={78} />
    </div>
  );
};

const WhatsApp: React.FC<{p: AdProps}> = ({p}) => {
  const banner = usePop(4, 14);
  const msg = usePop(28, 13);
  return (
    <div style={{position: 'absolute', inset: 0, background: '#ECE5DD', ...FONT}}>
      <div style={{height: 180, background: WA, display: 'flex', alignItems: 'flex-end', padding: '0 30px 26px', gap: 20, color: 'white'}}>
        <div style={{width: 70, height: 70, borderRadius: 35, background: '#9AD7C4', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 34}}>{p.customer[0]}</div>
        <div>
          <div style={{fontSize: 34}}>{p.customer}</div>
          <div style={{fontSize: 22, opacity: 0.8}}>online</div>
        </div>
      </div>
      <div style={{margin: '60px 30px 0 auto', width: 470, background: '#DCF8C6', borderRadius: 26, padding: '24px 28px', fontSize: 30, color: INK, lineHeight: 1.35, transform: `translateY(${(1 - msg) * 60}px) scale(${0.7 + 0.3 * msg})`, opacity: msg, boxShadow: '0 4px 10px rgba(0,0,0,0.1)'}}>
        <div style={{color: GREEN}}>🛍️ New order from {p.store}</div>
        <div style={{marginTop: 10}}>{p.order}</div>
        <div style={{marginTop: 10}}>Total: {p.total}</div>
        <div style={{fontSize: 20, color: '#888', textAlign: 'right', marginTop: 6}}>12:05 ✓✓</div>
      </div>
      <div style={{position: 'absolute', top: 80, left: 20, right: 20, height: 130, borderRadius: 30, background: 'rgba(255,255,255,0.97)', boxShadow: '0 12px 30px rgba(0,0,0,0.25)', display: 'flex', alignItems: 'center', gap: 20, padding: '0 24px', transform: `translateY(${(banner - 1) * 200}px)`}}>
        <div style={{width: 72, height: 72, borderRadius: 18, background: '#25D366', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40}}>💬</div>
        <div>
          <div style={{fontSize: 28, color: INK}}>New order! {p.total}</div>
          <div style={{fontSize: 24, color: '#666'}}>{p.order}</div>
        </div>
      </div>
    </div>
  );
};

const Phone: React.FC<{children: React.ReactNode}> = ({children}) => {
  const s = usePop(0, 14);
  return (
    <div style={{position: 'absolute', left: (1080 - 640) / 2, top: 470, width: 640, height: 1300, borderRadius: 90, background: '#111', padding: 18, boxShadow: '0 40px 80px rgba(0,0,0,0.35)', transform: `translateY(${(1 - s) * 400}px)`}}>
      <div style={{position: 'relative', width: '100%', height: '100%', borderRadius: 74, overflow: 'hidden'}}>
        {children}
        <div style={{position: 'absolute', top: 18, left: '50%', marginLeft: -80, width: 160, height: 44, borderRadius: 22, background: '#111'}} />
      </div>
    </div>
  );
};

const EndCard: React.FC = () => {
  const s = usePop(0, 10);
  const s2 = usePop(12);
  return (
    <AbsoluteFill style={{background: GREEN, alignItems: 'center', justifyContent: 'center', ...FONT, color: 'white'}}>
      <div style={{fontSize: 150, transform: `scale(${s})`}}>🛍️</div>
      <div style={{fontSize: 140, transform: `scale(${s})`}}>supersto.re</div>
      <div style={{fontSize: 56, marginTop: 30, opacity: s2, textAlign: 'center', lineHeight: 1.3}}>Your shop in ONE link<br />Free · 0% commission</div>
      <div style={{marginTop: 70, fontSize: 44, opacity: s2, background: 'white', color: GREEN, padding: '20px 44px', borderRadius: 50}}>Link in bio 👆</div>
    </AbsoluteFill>
  );
};

export const SuperstoreAd: React.FC<AdProps> = (p) => {
  const frame = useCurrentFrame();
  const steps = p.steps ?? ['Sign in with just your EMAIL', 'Add your products', 'Share ONE link', 'Customer taps Order…', 'The order lands in WHATSAPP 🤯'];
  const at = (s: number) => frame >= F(s);
  // Which product cards are visible while "adding products"
  const reveal = at(T.share) ? 4 : Math.max(0, Math.floor((frame - F(T.products) - 10) / 22) + 1);
  const bg = `linear-gradient(180deg, #F7C9B6 0%, #FBE7D6 100%)`;
  return (
    <AbsoluteFill style={{background: bg}}>
      <Audio src={staticFile('music.wav')} volume={0.35} />
      {[T.signin, T.products, T.share, T.tap, T.whatsapp, T.end].map((s) => (
        <Sequence key={s} from={F(s)} durationInFrames={20}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.5} /></Sequence>
      ))}
      {[0, 1, 2, 3].map((i) => (
        <Sequence key={i} from={F(T.products) + 10 + i * 22} durationInFrames={15}><Audio src={staticFile('sfx/pop.wav')} volume={0.6} /></Sequence>
      ))}
      <Sequence from={F(T.whatsapp) + 4} durationInFrames={40}><Audio src={staticFile('sfx/ding.wav')} /></Sequence>
      <Sequence from={F(T.whatsapp) + 28} durationInFrames={40}><Audio src={staticFile('sfx/sparkle.wav')} volume={0.7} /></Sequence>

      <Sequence durationInFrames={F(T.end)}>
        <Phone>
          {!at(T.signin) && <StorePage p={p} />}
          {at(T.signin) && !at(T.products) && <Sequence from={F(T.signin)} layout="none"><SignIn p={p} /></Sequence>}
          {at(T.products) && !at(T.tap) && <StorePage p={p} reveal={reveal} appearAt={F(T.products) + 10} highlightLink={at(T.share)} />}
          {at(T.tap) && !at(T.whatsapp) && (
            <Sequence from={F(T.tap)} layout="none">
              <StorePage p={p} pressed={frame > F(T.tap) + 45 && frame < F(T.tap) + 58} />
              <Tap x={302} y={1150} at={45} />
            </Sequence>
          )}
          {at(T.whatsapp) && <Sequence from={F(T.whatsapp)} layout="none"><WhatsApp p={p} /></Sequence>}
        </Phone>
      </Sequence>

      <Sequence durationInFrames={F(T.signin)}><Caption text={p.hook} big /></Sequence>
      {[T.signin, T.products, T.share, T.tap, T.whatsapp].map((s, i, arr) => (
        <Sequence key={s} from={F(s)} durationInFrames={F((arr[i + 1] ?? T.end) - s)}><Caption text={steps[i]} /></Sequence>
      ))}
      <Sequence from={F(T.end)}><EndCard /></Sequence>
    </AbsoluteFill>
  );
};
