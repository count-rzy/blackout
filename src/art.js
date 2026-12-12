import * as T from '../vendor/three.module.min.js';

export function random(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

// Print the title with chipped ink at a fixed resolution, independent of the viewport.
export function title(canvas) {
  const c = canvas.getContext('2d'),
    rng = random(87);
  c.font = '400px Impact, "Arial Black", sans-serif';
  for (const [text, y, color] of [
    ['DEAD', 4, '#e8e8df'],
    ['SIGNAL', 348, '#e34134'],
  ]) {
    c.save();
    const m = c.measureText(text);
    c.translate(4, y);
    c.scale(
      948 / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight),
      318 / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent),
    );
    c.fillStyle = color;
    c.fillText(text, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent);
    c.restore();
  }
  c.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 32500; i++) {
    c.globalAlpha = 0.06 + rng() ** 3 * 0.93;
    const x = rng() * 960,
      y = rng() * 670,
      r = 0.8 + rng() ** 6 * 4;
    c.fillRect(x, y, r, 0.55 + rng() * r);
    if (i % 80 === 0) c.fillRect(x, y, 4 + rng() ** 3 * 116, r * 0.7);
  }
  c.globalCompositeOperation = 'source-atop';
  c.globalAlpha = 0.22;
  c.fillStyle = '#16131b';
  for (let y = 2; y < 670; y += 5) c.fillRect(0, y, 960, 1);
}

export function texture(w, h, paint) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  paint(el.getContext('2d'), w, h);
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  map.magFilter = T.NearestFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return map;
}

export function surface(type) {
  const rng = random(733);
  return texture(128, 128, (c) => {
    c.fillStyle = '#bbb';
    c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 5800; i++) {
      const r = 1 + rng() ** 5 * 10;
      c.fillStyle = rng() < 0.45 ? '#fff4' : '#0003';
      c.fillRect(rng() * 128, rng() * 128, r, r * rng());
    }
    if (type === 'trail') {
      // Two worn tyre ruts, damp shoulders and chips in the gravel.
      for (let x = 0; x < 128; x++) {
        const edge = Math.abs(64 - x);
        c.fillStyle =
          'rgba(23,27,29,' +
          (Math.max(0, edge - 46) * 0.029 + 0.31 * Math.exp(-(((edge - 27) / 8) ** 2))) +
          ')';
        c.fillRect(x, 0, 1, 128);
      }
      for (let i = 0; i < 950; i++) {
        c.fillStyle = rng() < 0.5 ? '#2e333785' : '#eef9ff85';
        c.fillRect(rng() * 128, rng() * 128, 1 + rng() ** 5 * 4, 1);
      }
    }
    if (type === 'siding') {
      for (let y = 0; y < 128; y += 8) {
        c.fillStyle = '#0009';
        c.fillRect(0, y, 128, 1);
        c.fillStyle = '#fff5';
        c.fillRect(0, y + 1, 128, 1);
      }
    }
    if (type === 'metal') {
      for (let x = 0; x < 128; x += 8) {
        c.fillStyle = '#0006';
        c.fillRect(x, 0, 2, 128);
        c.fillStyle = '#fff5';
        c.fillRect(x + 2, 0, 1, 128);
      }
    }
    if (type === 'metal' || type === 'siding') {
      for (let i = 0; i < 90; i++) {
        const y = rng() < 0.6 ? 0 : Math.floor(rng() * 16) * 8;
        c.fillStyle = rng() < 0.5 ? '#68341632' : '#221e2128';
        c.fillRect(rng() * 128, y, 1 + rng() * 3, 1 + rng() ** 3 * 46);
      }
      for (const x of [3, 124])
        for (let y = 4; y < 128; y += 16) {
          c.fillStyle = '#292623';
          c.fillRect(x, y, 2, 2);
          c.fillStyle = '#dfd8c1';
          c.fillRect(x, y, 1, 1);
        }
    }
  });
}

export function sky(scene) {
  // A distant moon, broken cloud bands and a brighter fog bank near the horizon.
  const mat = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { clock: { value: 0 } },
    vertexShader: `
      varying vec3 dir;
      void main(){
        dir=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);
      }`,
    fragmentShader: `
      varying vec3 dir;
      uniform float clock;
      float noise(vec2 p){
        vec2 i=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        vec4 n=fract(sin(dot(i,vec2(37.,91.))+vec4(0.,37.,91.,128.))*15731.5);
        return mix(mix(n.x,n.y,f.x),mix(n.z,n.w,f.x),f.y);
      }
      void main(){
        vec3 d=normalize(dir);
        float h=max(0.,d.y);
        float r=distance(d,normalize(vec3(.13,.49,-1.)));
        vec2 p=d.xz/(h+.08)*vec2(2.2,5.)+vec2(clock*.021,0.);
        float cloud=.48*noise(p)+.28*noise(p*2.1)+.16*noise(p*5.)+.08*noise(p*12.);
        vec3 col=mix(vec3(.37,.49,.56),vec3(.024,.039,.083),smoothstep(.02,.67,h+cloud*.16));
        col+=vec3(.52,.72,.85)*(.42*exp(-r*4.)+.52*exp(-r*15.));
        col+=(cloud-.55)*vec3(.28,.33,.38);
        col+=vec3(.78,.79,.73)*(1.-smoothstep(.048,.05,r))*(1.1-cloud*.9);
        gl_FragColor=vec4(col,1.);
      }`,
  });
  const dome = new T.Mesh(new T.SphereGeometry(180, 32, 16), mat);
  dome.frustumCulled = false;
  dome.renderOrder = 10;
  scene.add(dome);
  return mat.uniforms.clock;
}

export function haze(scene) {
  const rng = random(510);
  const map = texture(256, 64, (c) => {
    for (let i = 0; i < 280; i++) {
      const x = 128 + (rng() - 0.5) * 182,
        y = 32 + (rng() - 0.5) * 18;
      const grad = c.createRadialGradient(x, y, 0, x, y, 20);
      grad.addColorStop(0, '#b8daff35');
      grad.addColorStop(1, '#b8daff00');
      c.fillStyle = grad;
      c.fillRect(x - 20, y - 20, 40, 40);
    }
  });
  const mat = new T.SpriteMaterial({
    map,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    opacity: 0.13,
    fog: false,
  });
  const banks = [
    [-16, 22],
    [9, 27],
    [6, 49],
    [-12, -10],
    [19, -12],
    [-37, 17],
    [-54, -6],
    [37, 26],
    [52, 42],
  ];
  const mist = banks.map(([x, z]) => {
    const bank = new T.Sprite(mat.clone());
    bank.scale.set(30, 3.6, 1);
    bank.position.set(x, 1, z);
    scene.add(bank);
    return bank;
  });
  return (time, count, camera) => {
    mist.forEach((s, i) => {
      s.position.x = banks[i][0] + Math.sin(i + time * 0.107) * 4;
      s.position.y = 1.55 + Math.sin(i + time * 0.24) * 0.11;
      const distance = camera.position.distanceTo(s.position);
      s.material.opacity =
        (0.13 + count * 0.018) *
        T.MathUtils.smoothstep(distance, 7, 18) *
        (1 - T.MathUtils.smoothstep(distance, 40, 68));
    });
  };
}

export function torch(camera, renderer) {
  // A falloff pattern projected through one small shadow map. The weak outer ring
  // lights the edge of the path without washing out the middle of the screen.
  const light = new T.SpotLight(0xfff2da, 0, 24, 0.61, 0.36, 1.28);
  light.map = texture(128, 128, (c) => {
    const beam = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [r, color] of [
      [0, '#fff'],
      [0.28, '#ededeb'],
      [0.49, '#b1b2ad'],
      [0.55, '#969591'],
      [0.59, '#a1a09c'],
      [0.68, '#666'],
      [0.89, '#3f4041'],
      [1, '#000'],
    ])
      beam.addColorStop(r, color);
    c.fillStyle = beam;
    c.fillRect(0, 0, 128, 128);
  });
  light.map.magFilter = T.LinearFilter;
  light.position.set(0, 0, 0);
  light.target.position.set(0, 0, -6);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  light.castShadow = true;
  light.shadow.mapSize.set(512, 512);
  light.shadow.camera.near = 0.09;
  light.shadow.normalBias = 0.025;
  light.shadow.bias = -0.00015;
  camera.add(light, light.target);
  return light;
}

export function motes(scene) {
  const rng = random(107);
  const points = [];
  for (let i = 0; i < 3600; i++) {
    const x = rng() * 152 - 76,
      z = rng() * 122 - 44;
    if (Math.abs(x) < 9 && Math.abs(z) < 7) continue;
    points.push(x, rng() * 16, z);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  const dust = new T.Points(
    geo,
    new T.PointsMaterial({
      size: 1.5,
      sizeAttenuation: false,
      color: 0xc5d6e6,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    }),
  );
  scene.add(dust);
  return dust;
}

// A single, deliberately off-balance figure under the entrance light.
export function watcher(scene) {
  const figure = new T.Group();
  const shade = new T.MeshLambertMaterial({ color: 0x19191e, flatShading: true,
    transparent: true, emissive: 0x030407 });
  const limbs = [];
  Object.assign(figure.userData, { limbs, shade });
  function part(geo, x, y, z, tilt = 0) {
    const mesh = new T.Mesh(geo, shade);
    mesh.position.set(x, y, z);
    mesh.rotation.z = tilt;
    figure.add(mesh);
    return mesh;
  }
  const head = part(new T.DodecahedronGeometry(0.159), 0.05, 1.94, 0.04);
  head.scale.set(0.86, 1.27, 1);
  figure.userData.head = head;
  part(new T.CylinderGeometry(0.11, 0.08, 0.25, 6), 0, 1.77, 0);
  part(new T.CylinderGeometry(0.266, 0.19, 0.88, 7), 0, 1.29, 0);
  for (const side of [-1, 1]) {
    const leg = part(new T.BoxGeometry(0.15, 1, 0.17), side * 0.13, 0.52, 0, side * 0.045);
    const arm = part(new T.CylinderGeometry(0.078, 0.045, 1.16, 5), side * 0.308, 1.13, 0, side * 0.096);
    const hand = part(new T.BoxGeometry(0.084, 0.21, 0.08), 0, -0.63, 0.012, side * 0.09);
    arm.add(hand);
    limbs.push({ leg, arm, side });
  }
  figure.position.set(-0.27, 0, 5.17);
  figure.visible = false;
  scene.add(figure);
  return figure;
}
