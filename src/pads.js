import * as T from 'three';
/* Adapted from https://github.com/souranyp-stack/koi-pond-garden (koi-pond.html)
MIT License

Copyright (c) 2026 Sourany Phomhome

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/

export function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
function hash3i(x, y, z, s) {
  let h =
    Math.imul(x | 0, 0x27d4eb2d) ^
    Math.imul(y | 0, 0x165667b1) ^
    Math.imul(z | 0, 0x9e3779b1) ^
    Math.imul(s | 0, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
function vnoise2P(x, y, p, s) {
  const xi = Math.floor(x),
    yi = Math.floor(y);
  const u = fade(x - xi),
    v = fade(y - yi);
  const X0 = ((xi % p) + p) % p,
    Y0 = ((yi % p) + p) % p,
    X1 = (X0 + 1) % p,
    Y1 = (Y0 + 1) % p;
  return (
    lerp(
      lerp(hash3i(X0, Y0, 0, s), hash3i(X1, Y0, 0, s), u),
      lerp(hash3i(X0, Y1, 0, s), hash3i(X1, Y1, 0, s), u),
      v,
    ) *
      2 -
    1
  );
}
function fbm2P(x, y, p, oct, s, gain = 0.5) {
  let a = 0.5,
    f = 1,
    sum = 0,
    n = 0;
  for (let o = 0; o < oct; o++) {
    sum += a * vnoise2P(x * f, y * f, p * f, s + o * 31);
    n += a;
    a *= gain;
    f *= 2;
  }
  return sum / n;
}
function srgbHex(hex) {
  return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
}
function mix3(a, b, t) {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}
const MAX_ANISO = 4;
function dataTex(data, w, h, srgb) {
  const t = new T.DataTexture(data, w, h, T.RGBAFormat, T.UnsignedByteType);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = MAX_ANISO;
  t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace;
  t.needsUpdate = true;
  return t;
}
function canvasTex(cv, srgb = true) {
  const t = new T.CanvasTexture(cv);
  t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace;
  t.anisotropy = MAX_ANISO;
  t.generateMipmaps = true;
  t.minFilter = T.LinearMipmapLinearFilter;
  return t;
}
function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
function heightToNormal(H, w, h, strength) {
  const out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const xl = (x - 1 + w) % w,
        xr = (x + 1) % w,
        yd = (y - 1 + h) % h,
        yu = (y + 1) % h;
      const dx = (H[y * w + xr] - H[y * w + xl]) * 0.5 * strength;
      const dy = (H[yu * w + x] - H[yd * w + x]) * 0.5 * strength;
      let nx = -dx,
        ny = -dy,
        nz = 1;
      const l = Math.hypot(nx, ny, nz);
      nx /= l;
      ny /= l;
      nz /= l;
      const i = (y * w + x) * 4;
      out[i] = nx * 127.5 + 127.5;
      out[i + 1] = ny * 127.5 + 127.5;
      out[i + 2] = nz * 127.5 + 127.5;
      out[i + 3] = 255;
    }
  return out;
}
export function padTextures() {
  const N = 256,
    cv = makeCanvas(N, N),
    g = cv.getContext('2d'),
    hv = makeCanvas(N, N),
    hg = hv.getContext('2d');
  const img = g.createImageData(N, N),
    d = img.data;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const u = x / N - 0.5,
        v = y / N - 0.5,
        r = Math.hypot(u, v) * 2;
      const m = fbm2P((x / N) * 6, (y / N) * 6, 6, 4, 71) * 0.5 + 0.5,
        fine = fbm2P((x / N) * 40, (y / N) * 40, 40, 2, 5) * 0.5 + 0.5;
      let c = mix3(
        srgbHex(0x769662),
        srgbHex(0x517656),
        smoothstep(0.1, 0.95, r) * 0.7 + m * 0.3,
      );
      c = mix3(c, srgbHex(0x7b8a34), smoothstep(0.66, 0.8, m) * 0.35); // sun-bleached patches
      c = mix3(
        c,
        srgbHex(0x6a4a24),
        smoothstep(
          0.8,
          0.9,
          fbm2P((x / N) * 14, (y / N) * 14, 14, 3, 9) * 0.5 + 0.5,
        ) * 0.5,
      ); // small brown blemishes
      c = mix3(c, srgbHex(0x94773f), smoothstep(0.9, 0.99, r) * 0.36); // reddish margin
      c = c.map((q) => q * (0.94 + 0.12 * fine));
      const i = (y * N + x) * 4;
      d[i] = c[0];
      d[i + 1] = c[1];
      d[i + 2] = c[2];
      d[i + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  // veins: primary rays from the centre forking twice, drawn into colour (lighter) and height (raised)
  hg.fillStyle = '#000';
  hg.fillRect(0, 0, N, N);
  const R = mulberry32(77);
  const vein = (x0, y0, a, len, w, depth) => {
    let x = x0,
      y = y0;
    const steps = 12;
    for (let s = 0; s < steps; s++) {
      a += (R() - 0.5) * 0.08;
      const nx = x + (Math.cos(a) * len) / steps,
        ny = y + (Math.sin(a) * len) / steps,
        ww = w * (1 - (s / steps) * 0.6);
      for (const [ctx, col] of [
        [g, 'rgba(192,213,134,0.42)'],
        [hg, 'rgba(255,255,255,0.5)'],
      ]) {
        ctx.strokeStyle = col;
        ctx.lineWidth = ww;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(nx, ny);
        ctx.stroke();
      }
      x = nx;
      y = ny;
      if (depth < 2 && s === Math.floor(steps * 0.55)) {
        vein(x, y, a + 0.35, len * 0.45, ww * 0.6, depth + 1);
        vein(x, y, a - 0.35, len * 0.45, ww * 0.6, depth + 1);
      }
    }
  };
  const nV = 21;
  for (let k = 0; k < nV; k++)
    vein(N / 2, N / 2, (k / nV) * Math.PI * 2 + R() * 0.1, N * 0.46, 1.75, 0);
  const tex = canvasTex(cv, true);
  const hd = hg.getImageData(0, 0, N, N).data,
    H = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++)
    H[i] =
      (hd[i * 4] / 255) * 0.6 +
      (fbm2P(((i % N) / N) * 30, (Math.floor(i / N) / N) * 30, 30, 2, 3) * 0.5 +
        0.5) *
        0.2;
  const nrm = dataTex(heightToNormal(H, N, N, 2.2), N, N, false);
  nrm.flipY = true;
  nrm.wrapS = nrm.wrapT = T.ClampToEdgeWrapping;
  tex.wrapS = tex.wrapT = T.ClampToEdgeWrapping;
  return { map: tex, normalMap: nrm };
}
export function padGeo(r, seed, lotus) {
  const NR = 10,
    NA = 72,
    notch = lotus ? 0 : 0.22,
    pos = [],
    uv = [],
    idx = [];
  for (let i = 0; i <= NR; i++)
    for (let j = 0; j <= NA; j++) {
      const t = i / NR,
        a = notch / 2 + (j / NA) * (Math.PI * 2 - notch);
      const wav =
        1 + 0.02 * Math.sin(a * 7 + seed) + 0.012 * Math.sin(a * 13 + seed * 2);
      const rr2 = r * t * wav;
      const y = lotus
        ? r * 0.26 * t * t +
          r * 0.11 * Math.sin(3 * a + seed) * t * t -
          r * 0.02 * Math.sin(a * 9 + seed) * t * t * t
        : r * (0.052 + 0.028 * Math.sin(a * 3 + seed)) * Math.pow(t, 5) +
          0.0015 * Math.sin(a * 5 + seed) * t * t * t +
          0.001 * (1 - t);
      pos.push(Math.cos(a) * rr2, y, Math.sin(a) * rr2);
      uv.push(
        0.5 + Math.cos(a) * t * wav * 0.49,
        0.5 + Math.sin(a) * t * wav * 0.49,
      );
    }
  for (let i = 0; i < NR; i++)
    for (let j = 0; j < NA; j++) {
      const a = i * (NA + 1) + j,
        b = a + NA + 1;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
