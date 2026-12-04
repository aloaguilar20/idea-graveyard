// Shared pieces for the text slides: fades, the kicker that names what a slide proves, counters.
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { FPS } from '../script';
import { C, mono, sans, serif } from '../theme';

export const useT = () => useCurrentFrame() / FPS;

export const fade = (t: number, at: number, d = 0.5) =>
  interpolate(t, [at, at + d], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });

/** Fade in and rise a little. */
export const enter = (t: number, at: number, dy = 18): React.CSSProperties => ({ opacity: fade(t, at), transform: `translateY(${(1 - fade(t, at)) * dy}px)` });

/** A number that counts up from 0. */
export const count = (t: number, at: number, to: number, d = 1.2) =>
  Math.round(interpolate(t, [at, at + d], [0, to], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) }));

/** Top line of a slide: the chapter, and in candle the judging question it answers. */
export const Kicker: React.FC<{ t: number; chapter: string; criterion?: string }> = ({ t, chapter, criterion }) => (
  <div style={{ display: 'flex', gap: 18, alignItems: 'center', fontFamily: sans, fontSize: 21, letterSpacing: '0.16em', textTransform: 'uppercase', opacity: fade(t, 0.1) }}>
    <span style={{ color: C.mist }}>{chapter}</span>
    {criterion && (
      <span style={{ color: C.candle, border: `1px solid rgba(242,176,74,0.45)`, borderRadius: 999, padding: '5px 14px', fontSize: 17, letterSpacing: '0.12em' }}>{criterion}</span>
    )}
  </div>
);

/** Full-bleed slide frame; content area stays above the caption band (880 px). */
export const Slide: React.FC<{ children: React.ReactNode; glow?: string }> = ({ children, glow = '#141922' }) => (
  <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(ellipse at 72% 38%, ${glow} 0%, ${C.void} 68%)`, color: C.bone }}>
    <div style={{ position: 'absolute', left: 130, right: 130, top: 76, height: 780 }}>{children}</div>
  </div>
);

export const H: React.FC<{ t: number; at: number; size?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ t, at, size = 84, children, style }) => (
  <div style={{ fontFamily: serif, fontWeight: 600, fontSize: size, lineHeight: 1.04, letterSpacing: '-0.01em', ...enter(t, at), ...style }}>{children}</div>
);

export const Src: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{ fontFamily: mono, fontSize: 17, color: C.mist, ...style }}>{children}</div>
);

export const Big: React.FC<{ value: React.ReactNode; of?: React.ReactNode; color?: string; size?: number }> = ({ value, of, color = C.bone, size = 150 }) => (
  <div style={{ fontFamily: serif, fontWeight: 600, fontSize: size, lineHeight: 0.95, color }}>
    {value}
    {of !== undefined && <span style={{ fontSize: size * 0.42, color: C.mist, fontWeight: 500 }}> {of}</span>}
  </div>
);
