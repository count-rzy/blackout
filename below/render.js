import * as T from '../vendor/three.module.min.js';
import { irradiance, illuminate } from './irradiance.js';

export const profiles = [
  { shadow: 0, detail: 180 },
  { shadow: 1024, detail: 480 },
  { shadow: 2048, detail: 950 },
];

export function seeded(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

// Periodic value noise. Use the same aggregate for relief and surface colour.
function grain(kind) {
  const random = seeded(812),
    n = 512;
  const pixels = new Uint8Array(n * n * 4);
  const field = new Float32Array(n * n);
  for (let size = 4; size <= 512; size *= 2) {
    const data = Float32Array.from({ length: size * size }, () => random() - 0.5);
    const at = (x, y) => data[(y % size) * size + (x % size)];
    const amplitude = size === 512 ? 92 : 39;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const u = (x * size) / n,
          v = (y * size) / n,
          i = Math.floor(u),
          j = Math.floor(v),
          a = u - i,
          b = v - j;
        field[y * n + x] +=
          amplitude *
          ((1 - b) * ((1 - a) * at(i, j) + a * at(i + 1, j)) +
            b * ((1 - a) * at(i, j + 1) + a * at(i + 1, j + 1)));
      }
  }
  for (let i = 0; i < field.length; i++) {
    const y = i >> 9,
      x = i % 512;
    const seam = Math.sin((y * Math.PI) / 32 + 0.5 * Math.sin((x * Math.PI) / 128) + field[i] * 0.006);
    const shade = 183 + field[i] - (kind === 'stone' && seam < -0.91 ? 51 : 0);
    pixels.fill(T.MathUtils.clamp(shade, 0, 255), i * 4, i * 4 + 3);
    pixels[i * 4 + 3] = 255;
  }
  const texture = new T.DataTexture(pixels, n, n);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

export function stage(canvas, profile, assets, display, shared) {
  const renderer =
    shared ??
    new T.WebGLRenderer({
      canvas,
      antialias: !display.mobile,
      powerPreference: 'high-performance',
    });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = !!profile.shadow;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(67, 1, 0.045, 440);
  scene.add(camera);
  scene.fog = new T.FogExp2(0x546575, 0.0086);
  scene.environment = assets.sky;
  const sky = new T.Mesh(
    new T.SphereGeometry(330, 40, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms: { pit: { value: assets.pit } },
      vertexShader: `varying vec3 dir;
      void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `#include <common>
      varying vec3 dir;uniform sampler2D pit;
      void main(){
        vec3 d=normalize(dir);
        vec2 coord=equirectUv(d);
        coord.x-=.071;
        // Preserve the quarry horizon but sample the actual pole overhead.
        coord.y=mix(.501+(coord.y-.5)*.77,coord.y,smoothstep(.55,.985,d.y));
        vec2 dx=dFdx(coord),dy=dFdy(coord);
        dx.x-=floor(dx.x+.5);
        dy.x-=floor(dy.x+.5);
        vec3 c=textureGrad(pit,coord,dx,dy).rgb;
        c=mix(c,texture2D(pit,vec2(.5,.999)).rgb,smoothstep(.986,1.,d.y));
        float h=smoothstep(.06,.61,d.y);
        vec3 haze=vec3(.074,.092,.126);
        vec3 daylight=mix(vec3(.25,.29,.36),vec3(.054,.091,.155),h);
        vec3 color=mix(c*daylight,haze,.44*(1.-h));
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  );
  sky.renderOrder = 99;
  scene.add(sky);
  renderer.toneMappingExposure = 1.04;
  const ambient = new T.HemisphereLight(0xb9d6ff, 0x5b6170, 0.44);
  const key = new T.DirectionalLight(0xc0d8ff, 1.1);
  key.position.set(16, 29, 19);
  key.castShadow = !!profile.shadow;
  Object.assign(key.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, near: 0.5, far: 85 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.setScalar(profile.shadow || 512);
  key.shadow.normalBias = 0.024;
  key.shadow.autoUpdate = false;
  key.shadow.needsUpdate = true;
  scene.add(ambient, key);
  const torch = new T.SpotLight(0xffefd6, 35, 18, 0.52, 0.85, 1.65);
  torch.position.set(0.16, -0.16, 0);
  torch.target.position.set(0, 0, -5);
  camera.add(torch, torch.target);
  const resize = () => {
    const cap = display.mobile ? (display.high ? 1440 : 960) : display.high ? 2560 : 1280;
    const scale = Math.min(
      devicePixelRatio * (display.high ? 1 : 0.65),
      cap / Math.max(innerWidth, innerHeight),
    );
    renderer.setSize(Math.round(innerWidth * scale), Math.round(innerHeight * scale), false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  };
  resize();
  const forward = new T.Vector3(),
    lit = new Set();
  function render() {
    const inside = T.MathUtils.smoothstep(-camera.position.z, -0.8, 3.8);
    scene.fog.density = 0.0086 - 0.005 * inside;
    renderer.toneMappingExposure = 1.04 + 0.19 * inside;
    ambient.intensity = 0.44 - 0.27 * inside;
    key.intensity = 0.65 * (1 - inside);
    const outside = camera.position.z > -1 || (scene.userData.unsealed && camera.getWorldDirection(forward).z > -0.72);
    const showInside =
      camera.position.z < 1 || (scene.userData.unsealed && camera.getWorldDirection(forward).z < 0.72);
    for (const object of scene.children) {
      if (object.userData.exterior) object.visible = outside;
      if (object.userData.interior) object.visible = showInside;
    }

    sky.position.copy(camera.position);
    if (!lit.size)
      scene.traverse((o) => {
        if (o.material?.isMeshStandardMaterial) lit.add(o.material);
      });
    for (const m of lit) m.envMapIntensity = 1 - 0.95 * inside;
    renderer.render(scene, camera);
  }
  function dispose(final = true) {
    const resources = new Set([assets.sky, assets.pit, key.shadow, assets.site]);
    scene.traverse((o) => {
      if (!o.isMesh && !o.isSprite) return;
      resources.add(o.geometry);
      resources.add(o.material);
      for (const t of Object.values(o.material)) if (t?.isTexture) resources.add(t);
      if (o.isInstancedMesh) o.dispose();
    });
    resources.forEach((r) => r.dispose());
    lit.clear();
    if (final) renderer.dispose();
  }
  assets.profile = profile;
  return { scene, camera, torch, render, resize, dispose, renderer, assets };
}

// Batch fixed geometry by surface and spatial cell, projecting UVs in metres.
export function builder(scene, assets) {
  const stone = grain('stone'),
    grit = grain('grit');
  const surface = (color, roughness, metalness = 0, map = grit, bumpScale = 0.025) =>
    new T.MeshStandardMaterial({ color, roughness, metalness, map, bumpMap: map, bumpScale });
  const mats = {
    rock: surface(0x999588, 0.83, 0, stone, 0.1),
    road: assets.road,
    cement: assets.cement,
    steel: assets.steel,
    red: surface(0xb14320, 0.6, 0.25),
    dark: surface(0x242930, 0.52, 0.32),
    amber: surface(0xe49335, 0.51, 0.32),
    rubber: surface(0x19191b, 0.9),
    wet: surface(0x3c4248, 0.23, 0.05, grit, 0.001),
    enamel: surface(0xccc5ae, 0.43),
    lamp: new T.MeshBasicMaterial({ color: 0xffde91 }),
    strip: new T.MeshBasicMaterial({ color: 0xd6fffa }),
    led: new T.MeshBasicMaterial({ color: 0xff4014 }),
  };

  mats.wet.color.set(0x1a1c1f);
  mats.wet.roughness = 0.095;
  assets.site = irradiance();
  for (const type of ['road', 'cement', 'dark', 'steel', 'red', 'amber'])
    illuminate(mats[type], assets.site, type === 'cement' ? assets.profile.shadow : 0);
  const batches = new Map(),
    cube = new T.BoxGeometry(),
    cylinder = new T.CylinderGeometry(0.5, 0.5, 1, 12);
  const obj = new T.Object3D(),
    v = new T.Vector3(),
    normal = v.clone(),
    nm = new T.Matrix3();
  function add(type, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, shape = cube) {
    if (type === 'wet') shape = cylinder;
    const id = [type, Math.floor((x + 15) / 30), Math.floor(z / 24)].join('/');
    if (!batches.has(id)) batches.set(id, { type, position: [], normal: [], uv: [], indices: [] });
    const b = batches.get(id),
      offset = b.position.length / 3;
    obj.position.set(x, y, z);
    obj.rotation.set(rx, ry, rz);
    obj.scale.set(w, h, d);
    obj.updateMatrix();
    nm.getNormalMatrix(obj.matrix);
    const a = shape.attributes;
    for (let i = 0; i < a.position.count; i++) {
      v.fromBufferAttribute(a.position, i).applyMatrix4(obj.matrix);

      normal.fromBufferAttribute(a.normal, i).applyNormalMatrix(nm);
      b.position.push(v.x, v.y, v.z);
      b.normal.push(normal.x, normal.y, normal.z);
      const side = Math.abs(normal.x) > 0.7;
      b.uv.push((side ? v.z : v.x) / 4, (Math.abs(normal.y) > 0.7 ? v.z : v.y) / 4);
    }
    for (const i of shape.index.array) b.indices.push(offset + i);
  }
  function pipe(type, x, y, z, r, h, rx = 0, rz = 0) {
    add(type, x, y, z, r * 2, h, r * 2, rx, 0, rz, cylinder);
  }
  function finish() {
    for (const b of batches.values()) {
      const g = new T.BufferGeometry();
      for (const k of ['position', 'normal', 'uv'])
        g.setAttribute(k, new T.Float32BufferAttribute(b[k], k === 'uv' ? 2 : 3));
      g.setIndex(b.indices);
      const mesh = new T.Mesh(g, mats[b.type]);
      if (b.type === 'road') mesh.renderOrder = 1;
      mesh.userData.exterior = b.type === 'rock' || b.type === 'road' || b.type === 'wet';
      g.computeBoundingBox();
      mesh.userData.interior = g.boundingBox.max.z < -1;
      mesh.receiveShadow = true;
      mesh.castShadow = !mesh.userData.exterior;
      scene.add(mesh);
    }
    batches.clear();
  }
  return { add, pipe, finish, mats };
}
