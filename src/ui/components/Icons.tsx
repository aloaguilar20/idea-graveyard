/** Status glyphs (UX_UI §5.3). Always paired with a text label by the caller. */
export const Candle = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size * 1.4} viewBox="0 0 16 22" aria-hidden="true">
    <rect x="5" y="9" width="6" height="12" rx="1" fill="var(--bone)" />
    <path d="M8,1 q5,6 0,9 q-5,-3 0,-9z" fill="var(--candle)" />
  </svg>
);

export const Tomb = ({ size = 16, color = 'var(--stone)' }: { size?: number; color?: string }) => (
  <svg width={size} height={size * 1.2} viewBox="0 0 16 19" aria-hidden="true">
    <path d="M2,18 v-10 a6,6 0 0 1 12,0 v10 z" fill={color} />
  </svg>
);
