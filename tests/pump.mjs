import { session } from './session.mjs';
import assert from 'node:assert/strict';

const before = process.argv.includes('--before');
await session(async page => {
  for (const [index, pose] of [
    [-44, -18, 0, 0.45], [-44, -20.8, 0, 1.4], [-43.66, -21.12, 2.52, 1.16],
    [-55, -13.5, 0, 0.64], [-55, -13.5, 0, 0.64, true], [-44, -20.8, 0, 1.4, true],
  ].entries()) {
    const pixels = await page.evaluate(p => window.inspect(...p), pose);
    console.log(index, 'bright red pixels', pixels);
    if (!before) assert.ok(pixels < 6500);
    await page.screenshot({ path: '.qa/pump-' + (before ? 'old-' : '') + index + '.jpg', quality: 85 });
  }
}, source => source.replace('  frame(previous);', `
  window.inspect = (x,z,yaw,pitch,hide) => {
    mode = 'paused';
    camera.position.set(x,1.62,z);
    camera.rotation.set(pitch,yaw,0,'YXZ');
    camera.fov = 70;
    camera.updateProjectionMatrix();
    menu.hidden = true;
    if (hide && x === -44) scene.children.find(m => m.position.distanceTo(new T.Vector3(-44,2.91,-20.82)) < .001)?.removeFromParent();
    if (hide && x === -55) {
      const matrix = new T.Matrix4();
      for (const group of scene.children.filter(m => m.isInstancedMesh)) {
        for(let i=0;i<group.count;i++) {
          group.getMatrixAt(i,matrix);
          if (new T.Vector3().setFromMatrixPosition(matrix).distanceTo(new T.Vector3(-55,1.75,-14)) < .001) {
            group.setMatrixAt(i,new T.Matrix4().makeScale(0,0,0));
            group.instanceMatrix.needsUpdate = true;
          }
        }
      }
    }
    world.update(camera);
    renderer.render(scene,camera);
    const gl = renderer.getContext(), pixels = new Uint8Array(1280*720*4);
    gl.readPixels(0,0,1280,720,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    let red = 0;
    for(let i=0;i<pixels.length;i+=4) if(pixels[i]>220 && pixels[i+1]<95 && pixels[i+2]<95) red++;
    return red;
  };
  frame(previous);`), before);
