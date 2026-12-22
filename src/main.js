import * as T from 'three';
import { padTextures, padGeo, mulberry32 } from './pads.js';
import { school } from './shoal.js';
import { surface } from './water.js';
import { boardUI } from './board.js';
import { stream } from './sound.js';

const canvas = document.querySelector('#pond');
const renderer = new T.WebGLRenderer({ canvas, antialias: true });
const camera = new T.OrthographicCamera(-8, 8, 5, -5, 0.1, 40);
camera.position.y = 15;
camera.rotation.x = -Math.PI / 2;
const pool = new T.Scene(),
  sky = new T.Scene();
const target = new T.WebGLRenderTarget(1, 1);
const { mesh, uniforms } = surface(target);
sky.add(mesh);
const light = new T.DirectionalLight(0xffefd1, 2.25);
light.position.set(-4, 6, -3);
sky.add(light, new T.HemisphereLight(0xfff8ec, 0x707e6a, 1.42));
const random = mulberry32(147);
const tau = 2 * Math.PI;

// Broken reflections of branches around the open water.
function canopy() {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d');
  const wash = g.createLinearGradient(0, 1024, 780, 0);
  ['#081e22', '#154744', '#387875', '#7baba0'].forEach((color, i) =>
    wash.addColorStop(i / 3, color),
  );
  g.fillStyle = wash;
  g.fillRect(0, 0, 1024, 1024);
  function branch(x, y, angle, len, level) {
    const a = angle + random() * 0.44 - 0.22;
    const u = x + Math.cos(a) * len,
      v = y + Math.sin(a) * len;
    g.strokeStyle = '#081f24a0';
    g.lineWidth = len * 0.065;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(u, v);
    g.stroke();
    if (level > 0) {
      for (const sign of [-1, 1])
        branch(
          u,
          v,
          a + sign * (0.18 + random() * 0.85),
          len * (0.58 + random() * 0.27),
          level - 1,
        );
    }
    if (level < 4)
      for (let k = 0; k < 14; k++) {
        g.fillStyle = random() < 0.88 ? '#071e2435' : '#8fad832e';
        g.beginPath();
        g.ellipse(
          u + random() * 92 - 46,
          v + random() * 92 - 46,
          5 + random() * 13,
          3 + random() * 4,
          a + random(),
          0,
          tau,
        );
        g.fill();
      }
  }
  branch(-80, 80, 0.38, 137, 6);
  branch(1100, 935, -2.55, 152, 6);
  branch(1080, 50, 2.68, 94, 5);
  branch(60, 1120, -1.37, 115, 5);
  for (let i = 0; i < 25000; i++) {
    g.fillStyle = i % 2 ? '#edf2c010' : '#09242515';
    g.fillRect(random() * 1024, random() * 1024, random() * 4, random() * 3);
  }
  for (let i = 0; i < 240; i++) {
    g.fillStyle = i % 4 ? '#f4e1a568' : '#fff5cecc';
    g.beginPath();
    g.ellipse(
      random() * 1024,
      random() * 1024,
      random() * 2 + 0.25,
      0.8,
      random() * tau,
      0,
      tau,
    );
    g.fill();
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
pool.background = canopy();
const shoal = school(pool);
const drop = stream(document.querySelector('#sound'));
let time = 0;
function touch(x, y) {
  uniforms.hit.value.set(x, y, time);
  drop();
}
canvas.onpointerdown = (e) =>
  touch(e.clientX / innerWidth, 1 - e.clientY / innerHeight);
const fullGarden = document.querySelector('#full-garden');
let gardenReveal;
boardUI((c) => {
  shoal.add(c, true);
  touch(0.5, 0.456);
  gardenReveal ??= window.setTimeout(() => { fullGarden.hidden = false; }, 900);
});

const textures = padTextures();
const pads = [];
const shade = document.createElement('canvas');
shade.width = shade.height = 128;
const pen = shade.getContext('2d'),
  fade = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
fade.addColorStop(0, '#061b1be0');
fade.addColorStop(0.68, '#021710a5');
fade.addColorStop(1, '#02171000');
pen.fillStyle = fade;
pen.fillRect(0, 0, 128, 128);
const shadowMat = new T.MeshBasicMaterial({
  transparent: true,
  map: new T.CanvasTexture(shade),
  depthWrite: false,
});
const disk = new T.PlaneGeometry(2.7, 2.7).rotateX(-Math.PI / 2);
function flower() {
  const bud = new T.Group();
  for (let i = 0; i < 23; i++) {
    const layer = Math.floor(i / 9);
    const geo = new T.SphereGeometry(1, 14, 14);
    const pos = geo.attributes.position,
      colors = [];
    for (let j = 0; j < pos.count; j++) {
      const z = (pos.getZ(j) + 1) * 0.5;
      pos.setXYZ(
        j,
        pos.getX(j) * 0.29 * (1.28 - z),
        pos.getY(j) * 0.067 + z * z * (0.27 + layer * 0.37),
        z * (1 - layer * 0.2),
      );
      colors.push(
        ...new T.Color('#fff2de')
          .lerp(new T.Color('#c54263'), Math.pow(z, 3) * 0.92 + 0.1)
          .toArray(),
      );
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const petal = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.94 }),
    );
    petal.rotation.y = i * 2.4;
    petal.position.y = i * 0.014;
    bud.add(petal);
  }
  const gold = new T.Mesh(
    new T.SphereGeometry(0.17, 16, 12),
    new T.MeshStandardMaterial({ color: 0xffbf38 }),
  );
  gold.position.y = 0.44;
  bud.add(gold);
  return bud;
}
for (const [x, y, r, bloom] of [
  [0.02, 0.26, 1.22],
  [0.124, 0.19, 0.76],
  [0.215, 0.124, 0.43],
  [0.08, 0.385, 0.47],
  [0.225, 0.18, 0.32],
  [0.142, 0.293, 0.58, true],
  [0.95, 0.74, 1.25],
  [0.86, 0.85, 1.03],
  [0.755, 0.91, 0.53],
  [0.995, 0.94, 0.67],
  [0.92, 0.565, 0.48],
  [0.81, 0.69, 0.72, true],
  [0.66, 1, 0.51],
  [0.025, 0.83, 0.68],
  [0.105, 0.94, 0.86],
  [0.945, 0.22, 0.68],
  [0.985, 0.33, 0.42],
  [0.25, 0.985, 0.28],
]) {
  const node = bloom
    ? flower()
    : new T.Mesh(
        padGeo(1, random() * 7, random() < 0.28),
        new T.MeshStandardMaterial({
          ...textures,
          side: T.DoubleSide,
          roughness: 0.95,
          color: new T.Color().setHSL(
            0.15 + random() * 0.08,
            0.27,
            0.44 + random() * 0.36,
          ),
        }),
      );
  node.rotation.y = random() * tau;
  const shadow = new T.Mesh(disk, shadowMat);
  sky.add(node);
  pool.add(shadow);
  pads.push({ node, shadow, x, y, r, bloom });
}
function resize() {
  const aspect = innerWidth / innerHeight,
    h = aspect < 1 ? 12 : 10,
    w = h * aspect;
  Object.assign(camera, {
    left: -w / 2,
    right: w / 2,
    top: h / 2,
    bottom: -h / 2,
  });
  camera.updateProjectionMatrix();
  uniforms.size.value.set(w, h);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.setSize(innerWidth, innerHeight, false);
  target.setSize(canvas.width, canvas.height);
  pads.forEach(({ node, shadow, x, y, r, bloom }, i) => {
    const radius = r * Math.min(1, w / 11);
    node.position.set(
      (x - 0.5) * w,
      bloom ? 0.48 : 0.04 + i * 0.014,
      (y - 0.5) * h,
    );
    shadow.position.set(node.position.x + 0.09, -0.05, node.position.z + 0.1);
    node.scale.setScalar(radius);
    shadow.scale.setScalar(radius);
  });
}
window.addEventListener('resize', resize);
resize();
let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.06, (now - last) / 1000);
  last = now;
  time += dt;
  uniforms.seconds.value = time;
  shoal.update(dt, camera.right * 2, camera.top * 2);
  pads.forEach(
    ({ node }, i) => (node.rotation.x = 0.055 * Math.sin(time * 0.6 + i)),
  );
  renderer.setRenderTarget(target);
  renderer.render(pool, camera);
  renderer.setRenderTarget(null);
  renderer.render(sky, camera);
});
