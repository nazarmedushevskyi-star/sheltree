// Real-time 3D product: textured rounded box (from photos) + amber dropper bottle.
import * as THREE from 'three';
import { RoundedBoxGeometry } from './lib/RoundedBoxGeometry.js';
import { RoomEnvironment } from './lib/RoomEnvironment.js';

const H = 1, W = 0.335;                 // box proportions measured from photos
export const P = {};

function loadTex(url, srgb = true) {
  return new Promise(res => new THREE.TextureLoader().load(url, t => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; res(t); }));
}

export async function init(canvas, size) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(window.devicePixelRatio || 1);
  renderer.setSize(size, size, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  const cam = new THREE.PerspectiveCamera(26, 1, 0.05, 50);

  // lights
  const key = new THREE.DirectionalLight(0xfff3e0, 2.6); key.position.set(-1.6, 4.2, 3.0); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 18; key.shadow.blurSamples = 25; key.shadow.bias = -0.0004;
  Object.assign(key.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5, near: 0.5, far: 10 });
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xdfffe8, 1.6); rim.position.set(2.5, 1.8, -2.5); scene.add(rim);
  const fill = new THREE.HemisphereLight(0xffffff, 0x8a9a80, 0.45); scene.add(fill);

  // ground: shadow catcher
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShadowMaterial({ opacity: 0.32 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  // ---- box ----
  const [tF, tS1, tS2] = await Promise.all([loadTex('tex/front.jpg'), loadTex('tex/howto.jpg'), loadTex('tex/facts.jpg')]);
  const paper = t => new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35 });
  const top = new THREE.MeshPhysicalMaterial({ color: 0x2a1d18, roughness: 0.5, clearcoat: 0.3 });
  // BoxGeometry groups: +x, -x, +y, -y, +z, -z
  const boxMats = [paper(tS1), paper(tS2), top, top, paper(tF), paper(tF)];
  const box = new THREE.Mesh(new RoundedBoxGeometry(W, H, W, 6, 0.012), boxMats);
  box.castShadow = true; box.position.y = H / 2;
  const boxG = new THREE.Group(); boxG.add(box); scene.add(boxG);

  // ---- bottle ----
  const r = 0.148, bodyH = 0.53;
  const prof = [];
  prof.push(new THREE.Vector2(0.0001, 0));
  for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; prof.push(new THREE.Vector2(r - 0.02 + 0.02 * Math.sin(a), 0.02 - 0.02 * Math.cos(a))); }
  prof.push(new THREE.Vector2(r, bodyH));
  for (let i = 1; i <= 14; i++) { const a = i / 14 * Math.PI / 2; prof.push(new THREE.Vector2(0.062 + (r - 0.062) * Math.cos(a), bodyH + 0.085 * Math.sin(a))); }
  prof.push(new THREE.Vector2(0.06, bodyH + 0.11));
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x5a2a0c, roughness: 0.06, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04, transmission: 0.0, sheen: 0, ior: 1.5, specularIntensity: 1 });
  const bottleBody = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), glass); bottleBody.castShadow = true;
  const labelTex = await loadTex('tex/label.jpg');
  labelTex.wrapS = THREE.RepeatWrapping; labelTex.offset.x = 0.5;   // centre the art toward +z
  const label = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.0015, r + 0.0015, bodyH - 0.06, 128, 1, true),
    new THREE.MeshPhysicalMaterial({ map: labelTex, roughness: 0.35, clearcoat: 0.5, clearcoatRoughness: 0.2 }));
  label.position.y = 0.03 + (bodyH - 0.06) / 2;
  const capMat = new THREE.MeshPhysicalMaterial({ color: 0x0c0c0c, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.3 });
  const capProf = [];
  const c0 = bodyH + 0.10, cH = 0.135, cr = 0.078;
  capProf.push(new THREE.Vector2(0.0001, c0));
  for (let i = 0; i <= 40; i++) { const y = c0 + i / 40 * cH; const rib = (i % 2 ? 0.003 : 0); capProf.push(new THREE.Vector2(cr - rib, y)); }
  capProf.push(new THREE.Vector2(cr - 0.01, c0 + cH + 0.004)); capProf.push(new THREE.Vector2(0.05, c0 + cH + 0.006));
  const cap = new THREE.Mesh(new THREE.LatheGeometry(capProf, 96), capMat); cap.castShadow = true;
  const bulbProf = [];
  const b0 = c0 + cH, bH = 0.21;
  for (let i = 0; i <= 30; i++) { const u = i / 30; const y = b0 + u * bH; const rr = u < 0.75 ? 0.05 - 0.008 * u + 0.004 * Math.sin(u * 12) * 0 : 0.044 * Math.sqrt(Math.max(0, 1 - Math.pow((u - 0.75) / 0.25, 2))); bulbProf.push(new THREE.Vector2(Math.max(rr, 0.0001), y)); }
  const bulb = new THREE.Mesh(new THREE.LatheGeometry(bulbProf, 64), new THREE.MeshPhysicalMaterial({ color: 0x111111, roughness: 0.55, sheen: 0.4, clearcoat: 0.2 }));
  bulb.castShadow = true;
  const bottleG = new THREE.Group(); bottleG.add(bottleBody, label, cap, bulb); scene.add(bottleG);

  const herbs = [];
  for (const n of ['cleavers', 'redclover', 'stillingia', 'pricklyash', 'dandelion']) {
    const t = await loadTex(`assets/h_${n}.png`);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
    sp.scale.set(0.3, 0.3, 1); sp.visible = false; scene.add(sp); herbs.push(sp);
  }
  Object.assign(P, { renderer, scene, cam, box, boxG, bottleG, key, ground, label, herbs });
  return P;
}

// state: {cam:{x,y,z,tx,ty,tz,fov,roll}, box:{x,z,y,ry,rx,rz,s,vis}, bottle:{...}, shadow, exposure}
export function draw(s) {
  const { renderer, scene, cam, boxG, bottleG, ground } = P;
  cam.fov = s.cam.fov || 26; cam.position.set(s.cam.x, s.cam.y, s.cam.z); cam.up.set(Math.sin(s.cam.roll || 0), Math.cos(s.cam.roll || 0), 0);
  cam.lookAt(s.cam.tx, s.cam.ty, s.cam.tz); cam.updateProjectionMatrix();
  const put = (g, o) => { g.visible = o && o.vis !== false; if (!g.visible) return; g.position.set(o.x || 0, o.y || 0, o.z || 0); g.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); g.scale.setScalar(o.s || 1); };
  put(boxG, s.box); put(bottleG, s.bottle);
  P.herbs.forEach((h, i) => { const o = s.herbs && s.herbs[i]; h.visible = !!o && o.a > 0.01; if (!h.visible) return; h.position.set(o.x, o.y, o.z); h.scale.set(o.s, o.s, 1); h.material.opacity = o.a; h.renderOrder = 10; });
  ground.material.opacity = s.shadow ?? 0.32; ground.visible = (s.shadow ?? 0.32) > 0.001;
  renderer.toneMappingExposure = s.exposure || 1.05;
  renderer.render(scene, cam);
}

export function project(obj) { const v = new THREE.Vector3(); obj.getWorldPosition(v); v.project(P.cam); return { x: (v.x + 1) / 2, y: (1 - v.y) / 2, z: v.z }; }
export function projectPoint(x, y, z) { const v = new THREE.Vector3(x, y, z).project(P.cam); return { x: (v.x + 1) / 2, y: (1 - v.y) / 2 }; }
