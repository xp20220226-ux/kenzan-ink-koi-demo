import * as THREE from 'three';
export function rippleTexture(size = 256, seed = 7) {
  const h = new Float32Array(size * size);
  let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const waves = [];
  for (let i = 0; i < 56; i++) {
    const k = 1 + Math.floor(Math.pow(rnd(), 1.6) * 22);
    const a = rnd() * Math.PI * 2;
    const kx = Math.round(Math.cos(a) * k),
      ky = Math.round(Math.sin(a) * k);
    if (kx === 0 && ky === 0) continue;
    waves.push([
      kx,
      ky,
      rnd() * Math.PI * 2,
      Math.pow(Math.hypot(kx, ky), -1.25),
    ]);
  }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      let v = 0;
      const u = (x / size) * Math.PI * 2,
        w = (y / size) * Math.PI * 2;
      for (const [kx, ky, ph, am] of waves) {
        const p = Math.sin(kx * u + ky * w + ph);
        v += am * (p - 0.35 * p * p * p);
      }
      h[y * size + x] = v;
    }
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const l = h[y * size + ((x - 1 + size) % size)],
        r = h[y * size + ((x + 1) % size)];
      const d = h[((y - 1 + size) % size) * size + x],
        u = h[((y + 1) % size) * size + x];
      let nx = (l - r) * 1.6,
        ny = (d - u) * 1.6,
        nz = 1;
      const len = Math.hypot(nx, ny, nz);
      const i = (y * size + x) * 4;
      data[i] = ((nx / len) * 0.5 + 0.5) * 255;
      data[i + 1] = ((ny / len) * 0.5 + 0.5) * 255;
      data[i + 2] = (nz / len) * 255;
      data[i + 3] = 255;
    }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

// Refraction samples the underwater pass only. Lotus pads remain above the glass.
export function surface(target) {
  const uniforms = {
    pool: { value: target.texture },
    ripples: { value: rippleTexture() },
    seconds: { value: 0 },
    size: { value: new THREE.Vector2() },
    hit: { value: new THREE.Vector3(0.5, 0.5, -20) },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: `
      varying vec2 v;
      void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }
    `,
    fragmentShader: `
      varying vec2 v;
      uniform sampler2D pool,ripples;
      uniform vec2 size;
      uniform vec3 hit;
      uniform float seconds;
      float ring(vec2 center,float age){
        float d=length((v-center)*size);
        float x=d-age*.86;
        return sin(27.*x)*exp(-8.*x*x)*smoothstep(0.,.24,age)*(1.-smoothstep(.3,3.,age));
      }
      void main(){
        float t=seconds;
        vec2 p=v*size;
        vec2 n=texture2D(ripples,p*.138+vec2(.018,-.009)*t).xy-.5;
        n+=.56*(texture2D(ripples,p.yx*.33-.017*t).yx-.5);
        float wave=ring(hit.xy,t-hit.z)+.42*ring(vec2(.67,.56),mod(t+1.,7.))
          +.36*ring(vec2(.29,.39),mod(t+4.,8.));
        n+=wave*.14;
        vec3 c=texture2D(pool,v+(.052*n)/size).rgb;
        float sky=smoothstep(-.28,.6,n.y*.25+v.x*.51+v.y*.65-.6);
        c+=vec3(.46,.7,.74)*(sky*.073+.021*n.y+.018*wave);
        c+=vec3(.96,.86,.68)*pow(clamp(dot(n,vec2(.94,.67))+.27,0.,1.),12.)*sky;
        c*=1.-.48*smoothstep(.29,.72,length(v-.5));
        gl_FragColor=vec4(max(c,vec3(0.)),1.);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return { mesh, uniforms };
}
