import * as T from '../vendor/three.module.min.js';
import { RGBELoader } from './RGBELoader.js';

const root = new URL('./assets/', import.meta.url);
async function read(path, kind) {
  const response = await fetch(new URL(path, root));
  if (!response.ok) throw Error(path + ' ' + response.status);
  return response[kind]();
}
async function texture(path, albedo = false, flip = true, low = false) {
  if (low) path = 'low/' + path;
  const tex = await new T.TextureLoader().loadAsync(new URL(path, root).href);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.anisotropy = low ? 2 : 8;
  tex.flipY = flip;
  if (albedo) tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
async function surface(low, name, scale, rock = false) {
  const [map, normalMap, arm, height] = await Promise.all([
    texture(name + '_Diffuse.jpg', true, true, low),
    texture(name + '_nor_gl.jpg', false, true, low),
    texture(name + '_arm.jpg', false, true, low),
    rock ? texture(name + '_Displacement.jpg', false, true, low) : null,
  ]);
  for (const t of [map, normalMap, arm]) t.repeat.setScalar(scale);
  const material = new T.MeshStandardMaterial({ map, normalMap, roughnessMap: arm, aoMap: arm });
  if (height) {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const ctx = c.getContext('2d');
    ctx.drawImage(height.image, 0, 0, 512, 512);
    const data = ctx.getImageData(0, 0, 512, 512).data;
    material.userData.height = (u, v) =>
      data[4 * ((Math.floor(-v * 512) & 511) * 512 + (Math.floor(u * 512) & 511))] / 255 - 0.5;
    height.dispose();
  }
  return material;
}

// These three static glTFs have independent meshes, tightly packed attributes,
// one embedded buffer and shared diffuse/normal/ARM JPEGs. No general scene importer.
async function model(low, name) {
  const file = await read(name + '.glb', 'arrayBuffer');
  const header = new DataView(file);
  const length = header.getUint32(12, true);
  if (
    header.getUint32(0, true) !== 0x46546c67 ||
    header.getUint32(4, true) !== 2 ||
    header.getUint32(8, true) !== file.byteLength ||
    header.getUint32(16, true) !== 0x4e4f534a ||
    header.getUint32(24 + length, true) !== 0x004e4942
  )
    throw Error('Invalid GLB ' + name);
  const doc = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 20, length)));
  const buffer = file.slice(28 + length);
  const [normalMap, map, arm] = await Promise.all(
    doc.images.slice(0, 3).map(({ uri }, i) => texture(uri, i === 1, false, low)),
  );
  const materials = doc.materials.map(
    (m) =>
      new T.MeshStandardMaterial({
        map,
        normalMap,
        roughnessMap: arm,
        metalnessMap: arm,
        metalness: m.pbrMetallicRoughness.metallicFactor ?? 1,
        side: T.DoubleSide,
        transparent: m.alphaMode === 'BLEND',
        opacity: m.alphaMode === 'BLEND' ? 0.36 : 1,
      }),
  );
  function attribute(i) {
    const a = doc.accessors[i],
      view = doc.bufferViews[a.bufferView];
    const ArrayType = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array }[a.componentType];
    const width = { VEC2: 2, VEC3: 3, SCALAR: 1 }[a.type];
    if (view.byteStride || !width || !ArrayType) throw Error('Unexpected glTF layout: ' + name);
    return new T.BufferAttribute(
      new ArrayType(buffer, (view.byteOffset || 0) + (a.byteOffset || 0), a.count * width),
      width,
    );
  }
  return doc.meshes.map((mesh) => {
    const group = new T.Group();
    for (const part of mesh.primitives) {
      const g = new T.BufferGeometry();
      for (const [key, semantic] of Object.entries({
        position: 'POSITION',
        normal: 'NORMAL',
        uv: 'TEXCOORD_0',
      }))
        g.setAttribute(key, attribute(part.attributes[semantic]));
      g.setIndex(attribute(part.indices));
      const child = new T.Mesh(g, materials[part.material]);
      child.castShadow = child.receiveShadow = true;
      group.add(child);
    }
    const box = new T.Box3().setFromObject(group);
    const center = box.getCenter(new T.Vector3());
    for (const child of group.children) child.geometry.translate(-center.x, -box.min.y, -center.z);
    return group;
  });
}
export async function load(low) {
  const [pit, hdr, rock, bench, road, cement, steel, [face], [machine], grass] = await Promise.all([
    texture('pit.jpg', true, true, low),
    low ? null : new RGBELoader().loadAsync(new URL('sky.hdr', root).href),
    surface(low, 'quarry_wall', 1, true),
    surface(low, 'quarry_wall_02', 1, true),
    surface(low, 'gravel_road', 1.45),
    surface(low, 'concrete_wall_004', 1.35),
    surface(low, 'rusty_metal_sheet', 1.7),
    model(low, 'rock_face_01'),
    model(low, 'old_military_compressor'),
    model(low, 'grass_bermuda_01'),
  ]);
  pit.wrapT = T.ClampToEdgeWrapping;
  const sky = hdr || new T.CanvasTexture(document.createElement('canvas'));
  if (low) {
    sky.image.width = 512;
    sky.image.height = 256;
    const ctx = sky.image.getContext('2d');
    ctx.drawImage(pit.image, 0, 0, 512, 256);
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = '#819dc7';
    ctx.fillRect(0, 0, 512, 256);
    sky.colorSpace = T.SRGBColorSpace;
  }
  sky.mapping = T.EquirectangularReflectionMapping;
  // Normalize photographic HDR exposure in linear space before PMREM generation.
  if (hdr) {
    const data = sky.image.data;
    let sum = 0;
    for (let i = 1; i < data.length / 2; i += 64) sum += T.DataUtils.fromHalfFloat(data[i]);
    const gain = 0.32 / Math.max(0.00001, (sum * 128) / data.length);
    for (let i = 0; i < data.length; i += 4)
      for (let j = 0; j < 3; j++)
        data[i + j] = T.DataUtils.toHalfFloat(
          Math.min(14, T.DataUtils.fromHalfFloat(data[i + j]) * gain * [0.23, 0.37, 0.58][j]),
        );
  }
  road.color.set(0x96989b);
  road.roughness = 0.88;
  road.normalScale.set(0.46, 0.46);
  road.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      vec2 metres=vMapUv*2.75862;
      float grit=texture2D(map,vMapUv*.21+vec2(.24,.51)).r;
      float track=abs(abs(metres.x+.14*sin(metres.y*.55)+.11*sin(metres.y)) - 1.15);
      float compressed=1.-smoothstep(.04,.38,track+grit*.19);
      float damp=smoothstep(.16,.56,grit+.14*sin(metres.x*1.7+metres.y*.83));
      float shoulder=smoothstep(4.38,6.3,abs(metres.x)+grit*1.3);
      diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(map,vMapUv*.41).rgb*vec3(.26,.27,.28),shoulder);
      diffuseColor.rgb*=.54+.7*grit+.4*compressed-.3*damp;
    `,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(.39+roughnessFactor*.74-.42*damp-.13*compressed+.26*shoulder,.16,1.);
    `,
      );
  };
  cement.color.set(0xbdbdc1);
  steel.color.set(0x82868c);
  steel.metalness = 0.42;
  return { pit, sky, rock, bench, road, cement, steel, face, machine, grass };
}
