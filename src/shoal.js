import * as T from "three";
function flex(mesh, e, age, i, dt, push, bend) {
  const effort = 0.5 + 0.5 * Math.sin(age * 1.64 + i);
  e.beat += dt * (4.65 + effort * 1.55 + push * 2.7);
  const { position, uv } = mesh.geometry.attributes;
  for (let j = 0; j < position.count; j++) {
    const tail = 1 - uv.getX(j);
    const wave =
      Math.sin(e.beat - tail * 5.25) * (0.085 + 0.038 * effort + 0.042 * push);
    const sweep =
      (wave + T.MathUtils.clamp(bend, -0.38, 0.38) * 0.55) * tail * tail;
    position.setZ(j, (0.5 - uv.getY(j)) * 0.52 + sweep);
    position.setX(j, (0.5 - tail) * 1.04 + sweep * sweep * 0.83);
  }
  position.needsUpdate = true;
}

// Four ink washes. The drawing surface and seed fish share the same UV space.
export function seed(i) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const g = canvas.getContext("2d");
  const base = ["#ffefd2", "#ff632f", "#efede2", "#ffc25c"][i];
  const body = new Path2D(
    "M109 128C190 120 273 66 386 82C470 96 470 160 386 174C273 190 190 136 109 128",
  );
  for (const side of [1, -1]) {
    g.save();
    g.translate(0, 128);
    g.scale(1, side);
    g.fillStyle = base;
    g.globalAlpha = 0.76;
    for (const path of [
      "M142 1Q72 15 11 76Q64 47 111 55L165 0",
      "M350 36Q330 95 257 96Q287 69 291 27",
      "M234 19Q209 54 164 55L196 16",
    ]) {
      g.fill(new Path2D(path));
    }
    g.lineWidth = 2;
    g.strokeStyle = base;
    for (let k = 0; k < 10; k++) {
      g.beginPath();
      g.moveTo(325, 36);
      g.lineTo(254 + k * 6, 95 - k * 2);
      g.stroke();
      g.beginPath();
      g.moveTo(135, 1);
      g.lineTo(14 + k * 10, 78 - k * 2);
      g.stroke();
    }
    g.restore();
  }
  g.fillStyle = base;
  g.fill(body);
  g.save();
  g.clip(body);
  const red = "#e6421d",
    black = "#1a282c";
  for (const [x, y, r, tone] of [
    [405, 118, 29, red],
    [319, 152, 39, red],
    [238, 108, 30, red],
    [175, 135, 15, red],
    [362, 87, 23, black],
    [263, 164, 26, black],
    [294, 101, 16, black],
  ]) {
    if (i === 3 || (i === 0 && tone === black)) continue;
    g.fillStyle = i === 2 && x !== 405 ? black : tone;
    for (let n = 0; n < 13; n++) {
      g.beginPath();
      g.arc(
        x + r * 0.57 * Math.sin(n * 12),
        y + r * 0.58 * Math.cos(n * 4),
        r * 0.57,
        0,
        7,
      );
      g.fill();
    }
  }
  const wash = g.createLinearGradient(0, 78, 0, 178);
  ["#17292788", "#fff5d63d", "#fff4", "#462f1550", "#13252699"].forEach(
    (c, k) => wash.addColorStop(k / 4, c),
  );
  g.fillStyle = wash;
  g.fillRect(0, 0, 512, 256);
  g.restore();
  for (const y of [103, 153]) {
    g.beginPath();
    g.arc(424, y, 5, 0, 7);
    g.fillStyle = black;
    g.fill();
  }
  return canvas;
}

export function school(scene) {
  const fish = [];
  function add(canvas, launch = false) {
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const geo = new T.PlaneGeometry(1.04, 0.52, 24, 2).rotateX(-Math.PI / 2);
    const mesh = new T.Mesh(
      geo,
      new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    );
    const shadow = new T.Mesh(
      geo,
      new T.MeshBasicMaterial({
        map,
        color: 0x09242a,
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
      }),
    );
    shadow.renderOrder = -1;
    scene.add(mesh, shadow);
    const i = fish.length;
    fish.push({
      mesh,
      shadow,
      beat: i * 1.9,
      phase: launch ? 0 : (i * Math.PI) / 2 + 0.48,
      age: 0,
      launch,
    });
    if (fish.length > 12) {
      const old = fish.shift();
      scene.remove(old.mesh, old.shadow);
      old.mesh.geometry.dispose();
      old.mesh.material.map.dispose();
      old.shadow.material.dispose();
      old.mesh.material.dispose();
    }
    document
      .querySelector("#pond")
      .setAttribute(
        "aria-label",
        "Lotus pond with " + fish.length + " swimming ink koi",
      );
  }
  for (let i = 0; i < 4; i++) add(seed(i));
  function update(dt, w, h) {
    fish.forEach((e, i) => {
      const { mesh, shadow } = e;
      e.age += dt;
      const push = e.launch ? Math.exp(-e.age * 0.95) : 0;
      // Begin in open water, then move out to the main shoal.
      const approach = e.launch ? Math.exp(-e.age * e.age * 0.055) : 0;
      const rx =
        w * T.MathUtils.lerp(0.245 + 0.042 * Math.sin(i * 4), 0.16, approach);
      const rz =
        h * T.MathUtils.lerp(0.242 + 0.044 * Math.cos(i * 4), 0.044, approach);
      const speed =
        (0.62 + 0.12 * Math.cos(i * 2 + e.age * 0.6) + push * 0.32) /
        Math.hypot(rx * Math.cos(e.phase), rz * Math.sin(e.phase));
      e.phase += speed * dt;
      const a = e.phase;
      mesh.position.set(rx * Math.sin(a), -0.15 - i * 0.015, rz * Math.cos(a));
      mesh.rotation.y = Math.atan2(rz * Math.sin(a), rx * Math.cos(a));
      mesh.scale.setScalar(
        Math.min(2.54, w * 0.352) * (1 + 0.12 * Math.cos(i * 3)),
      );
      mesh.material.opacity =
        0.94 - 0.07 * Math.sin(e.age * 0.7 + i) - push * 0.55;
      flex(mesh, e, e.age, i, dt, push, speed * 0.47);
      shadow.position.copy(mesh.position).addScalar(0.1);
      shadow.position.y = -0.7;
      shadow.rotation.copy(mesh.rotation);
      shadow.scale.copy(mesh.scale);
    });
  }
  return { add, update };
}
