/**
 * Convert a 6-digit hex color (#RRGGBB) into OKLCH components ("L C H")
 * compatible with Tailwind's `oklch(var(--primary) / <alpha-value>)`.
 */
export function hexToOklch(hex: string): {
  l: number;
  c: number;
  h: number;
  css: string;
  darkModeCss: string;
  foregroundCss: string;
  darkForegroundCss: string;
} | null {
  const clean = hex.trim();
  if (!/^#[0-9A-Fa-f]{6}$/.test(clean)) return null;

  const r8 = parseInt(clean.slice(1, 3), 16) / 255;
  const g8 = parseInt(clean.slice(3, 5), 16) / 255;
  const b8 = parseInt(clean.slice(5, 7), 16) / 255;

  const toLinear = (v: number) =>
    v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);

  const r = toLinear(r8);
  const g = toLinear(g8);
  const b = toLinear(b8);

  const l_ = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m_ = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s_ = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);

  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const A = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const B = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;

  const C = Math.sqrt(A * A + B * B);
  let H = (Math.atan2(B, A) * 180) / Math.PI;
  if (H < 0) H += 360;

  const fmt = (n: number) => Number(n.toFixed(4));
  // Ensure dark-mode primary has enough lightness to be legible on dark surfaces
  const darkL = L < 0.56 ? Math.min(0.72, L + 0.22) : L;

  return {
    l: fmt(L),
    c: fmt(C),
    h: fmt(H),
    css: `${fmt(L)} ${fmt(C)} ${fmt(H)}`,
    darkModeCss: `${fmt(darkL)} ${fmt(C)} ${fmt(H)}`,
    foregroundCss: L > 0.68 ? "0.14 0.02 260" : "0.985 0 0",
    darkForegroundCss: darkL > 0.68 ? "0.14 0.02 260" : "0.985 0 0",
  };
}
