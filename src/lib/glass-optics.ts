/* Distance-field routines adapted from rdev/liquid-glass-react src/shader-utils.ts
 * ac48eab18d1f7f444ae30002d240cae29c863a21, Max Rovensky (MIT),
 * originally adapted from shuding/liquid-glass (Shu Ding, MIT).
 * Full notices in docs/licenses/LIQUID-GLASS-MIT.txt and SHUDING-LIQUID-GLASS-MIT.txt.
 * This is a bounded, static decorative displacement map, not a filter on text.
 */
function smoothStep(a: number, b: number, t: number): number {
  t = Math.max(0, Math.min(1, (t - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

function length(x: number, y: number): number {
  return Math.sqrt(x * x + y * y)
}

export function roundedRectSDF(x: number, y: number, width: number, height: number, radius: number): number {
  const qx = Math.abs(x) - width + radius
  const qy = Math.abs(y) - height + radius
  return Math.min(Math.max(qx, qy), 0) + length(Math.max(qx, 0), Math.max(qy, 0)) - radius
}


export function opticalOffset(u: number, v: number) {
  const x = u - .5, y = v - .5;
  const distance = roundedRectSDF(x, y, .47, .46, .15);
  const strength = smoothStep(.15, 0, Math.abs(distance));
  const scale = strength * .12;
  return { x: -x * scale, y: -y * scale };
}
export function displacementPixels(width = 64, height = 64) {
  const w = Math.max(2, Math.min(128, Math.floor(width) || 64));
  const h = Math.max(2, Math.min(128, Math.floor(height) || 64));
  const pixels = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const pos = opticalOffset(x / (w - 1), y / (h - 1));
      const i = (y * w + x) * 4;
      pixels[i] = (pos.x / .12 + .5) * 255;
      pixels[i + 1] = (pos.y / .12 + .5) * 255;
      pixels[i + 2] = pixels[i + 1];
      pixels[i + 3] = 255;
    }
  }
  return { width: w, height: h, pixels };
}
