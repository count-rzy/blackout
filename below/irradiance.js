import * as T from '../vendor/three.module.min.js';
import { cabinets, cover, walls } from './layout.js';

// Linear top-down atlas, 10 cm per texel. Red and green hold two lamp
// temperatures, blue stores floor visibility around fixed equipment.
export function irradiance() {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 960;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(10, 0, 0, 10, 320, 420);
  ctx.fillStyle = '#0000ff';
  ctx.fillRect(-32, -42, 64, 96);
  ctx.globalCompositeOperation = 'lighter';
  function pool(x, z, r, warm, power) {
    const gradient = ctx.createRadialGradient(x, z, 0, x, z, r);
    const tint = warm ? '255,0,0' : '0,255,0';
    for (const [t, strength] of [[0, 1], [0.34, 0.57], [0.72, 0.09], [1, 0]])
      gradient.addColorStop(t, 'rgba(' + tint + ',' + power * strength + ')');
    ctx.fillStyle = gradient;
    ctx.fillRect(x - r, z - r, 2 * r, 2 * r);
  }
  for (const s of [-1, 1]) {
    for (const x of [8.3, 12, 21])
      for (const z of [-4, -16, -30]) pool(s * x, z, 7, false, 0.64);
    for (const z of [-12, -25]) pool(s * 18, z + 1, 5.3, false, 0.78);
    for (let i = 0; i < 8; i++) pool(s * 28.92, 3 + 4 * i, 3.6, true, 0.36);
    for (const z of [9.6, 19.26, 28.92, 38.58]) pool(s * 6.4, z, 2.9, true, 0.3);
    pool(s * 21.25, 0.6, 5, true, 0.66);
  }
  pool(0, -3, 5, false, 0.36);
  pool(0, -8, 5, true, 0.38);
  for (const [x, z] of cabinets) pool(x, z + 1, 4.4, true, 0.86);
  ctx.globalCompositeOperation = 'source-over';
  for (const [x, z, w, d] of [...walls, ...cover, ...cabinets]) {
    for (let i = 1; i <= 10; i++) {
      const pad = 0.009 * i * i;
      ctx.fillStyle = 'rgba(0,0,0,0.14)';
      ctx.fillRect(x - w / 2 - pad, z - d / 2 - pad, w + 2 * pad, d + 2 * pad);
    }
  }
  const atlas = new T.CanvasTexture(canvas);
  atlas.flipY = false;
  return atlas;
}

export function illuminate(material, atlas, concrete) {
  const compile = material.onBeforeCompile;
  material.customProgramCacheKey = () => 'site-' + concrete + compile.toString();
  material.onBeforeCompile = (shader) => {
    compile.call(material, shader);
    shader.uniforms.site = { value: atlas };
    shader.vertexShader = 'varying vec3 sitePos;\n' + shader.vertexShader.replace(
      '#include <worldpos_vertex>',
      '#include <worldpos_vertex>\nsitePos=(modelMatrix*vec4(transformed,1.)).xyz;',
    );
    shader.fragmentShader = 'varying vec3 sitePos; uniform sampler2D site;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 field=texture2D(site,(sitePos.xz+vec2(32.,42.))/vec2(64.,96.)).rgb;
      float height=sitePos.y-max(0.,sitePos.z-8.)*.155;
      float contact=mix(field.b,1.,smoothstep(.02,.64,height));
      vec3 light=vec3(.82,.44,.21)*field.r+vec3(.38,.72,.84)*field.g;
      outgoingLight=(outgoingLight+diffuseColor.rgb*light)*contact;
      #include <opaque_fragment>`,
    );
    if (concrete) shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
      float streak=texture2D(map,vMapUv*vec2(2.3,.19)).r;
      float mineral=texture2D(map,vMapUv*.37+vec2(.22,.4)).r;
      float tide=1.-smoothstep(.08,.59,sitePos.y-mineral*.32);
      float stain=smoothstep(.16,.48,streak+mineral*.33);
      diffuseColor.rgb*=mix(vec3(.48,.43,.35),vec3(1.13),stain);
      diffuseColor.rgb*=1.-.28*tide;`,
    );
    if (concrete >= 2048) shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `// Project the reflected ray onto the fixture plane over damp concrete.
      if(abs(sitePos.y)<.015 && sitePos.z<0.){
        vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        vec2 hit=sitePos.xz+ray.xz*2.92/max(.14,ray.y);
        vec2 pool=texture2D(site,(hit+vec2(32.,42.))/vec2(64.,96.)).rg;
        float film=smoothstep(.12,.43,mineral*.75+streak*.25);
        float grazing=1.-clamp(ray.y,0.,1.);
        outgoingLight+=contact*film*(.025+.14*grazing*grazing)*
          (vec3(1.,.54,.23)*pool.r+vec3(.44,.82,1.)*pool.g);
      }
      #include <opaque_fragment>`,
    );
  };
}
