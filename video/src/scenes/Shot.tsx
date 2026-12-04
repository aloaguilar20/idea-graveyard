import { AbsoluteFill, Easing, Img, interpolate, OffthreadVideo, staticFile, useCurrentFrame } from 'remotion';
import { FPS, type Cam, type Mark } from '../script';
import { C, mono } from '../theme';

const W = 1920;
/** The screenshot fills the top of the frame; the band below it is for captions. */
export const VIEW_H = 880;

/** The camera at time t: eased between the two keyframes around it. */
function camAt(cams: Cam[], t: number): Cam {
  if (t <= cams[0].at) return cams[0];
  for (let i = 1; i < cams.length; i++) {
    const a = cams[i - 1];
    const b = cams[i];
    if (t <= b.at) {
      const k = Easing.inOut(Easing.cubic)((t - a.at) / (b.at - a.at || 1));
      return { at: t, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, w: a.w + (b.w - a.w) * k };
    }
  }
  return cams[cams.length - 1];
}

/** A screenshot of the app, moved by the camera, with highlights that appear when the voice names them. */
/** `video`: a screen recording in public/clips/ instead of a screenshot. */
export const Shot: React.FC<{ shot?: string; video?: string; label: string; cams: Cam[]; marks?: Mark[] }> = ({ shot, video, label, cams, marks = [] }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const raw = camAt(cams, t);
  // Keep the camera inside the screenshot.
  const cam = { ...raw, x: Math.min(Math.max(raw.x, 0), W - raw.w), y: Math.min(Math.max(raw.y, 0), 1080 - (raw.w * VIEW_H) / W) };
  const s = W / cam.w;
  return (
    <AbsoluteFill style={{ backgroundColor: C.void }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: VIEW_H, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', width: W, height: 1080, transformOrigin: '0 0', transform: `scale(${s}) translate(${-cam.x}px, ${-cam.y}px)` }}>
        {video ? (
          <OffthreadVideo src={staticFile(`clips/${video}.mp4`)} muted style={{ width: W, height: 1080, display: 'block' }} />
        ) : (
          <Img src={staticFile(`shots/${shot}.png`)} style={{ width: W, height: 1080, display: 'block' }} />
        )}
        {marks.map((m, i) => {
          const o = interpolate(t, [m.at, m.at + 0.35], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: m.x - 6,
                top: m.y - 6,
                width: m.w + 12,
                height: m.h + 12,
                borderRadius: 12,
                border: `${3 / s}px solid ${C.candle}`,
                boxShadow: `0 0 ${24 / s}px rgba(242,176,74,0.55)`,
                opacity: o,
              }}
            />
          );
        })}
      </div>
      </div>
      <div style={{ position: 'absolute', left: 40, top: 896, fontFamily: mono, fontSize: 18, color: C.mist, display: 'flex', alignItems: 'center', gap: 10 }}>
        {video && <span style={{ width: 10, height: 10, borderRadius: '50%', background: C.ember, display: 'inline-block' }} />}
        {label}
      </div>
    </AbsoluteFill>
  );
};
