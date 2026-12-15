import * as THREE from 'three';

/* ============================================================
   الليلة — أول أوضة
   ============================================================ */

const ROOM = { w: 5.2, d: 4.0, h: 2.72 };
const HALF_W = ROOM.w / 2, HALF_D = ROOM.d / 2;

/* ---------- renderer / scene ---------- */
const host = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.outputColorSpace = THREE.SRGBColorSpace;
host.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x030405);
scene.fog = new THREE.FogExp2(0x05070b, 0.042);

const camera = new THREE.PerspectiveCamera(74, window.innerWidth / window.innerHeight, 0.04, 60);
camera.rotation.order = 'YXZ';
const player = { pos: new THREE.Vector3(-0.25, 1.62, 1.45), yaw: -0.62, pitch: -0.05, bob: 0, speed: 1.55 };

/* ---------- procedural textures ---------- */
function makeTex(size, draw, repX = 1, repY = 1, srgb = true) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  draw(g, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repX, repY);
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function grain(g, size, amount, alpha) {
  for (let i = 0; i < amount; i++) {
    const x = Math.random() * size, y = Math.random() * size;
    const v = Math.random() * 255;
    g.fillStyle = `rgba(${v},${v},${v},${alpha})`;
    g.fillRect(x, y, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }
}

const wallTex = makeTex(512, (g, s) => {
  g.fillStyle = '#3c3b37'; g.fillRect(0, 0, s, s);
  // faint vertical wallpaper streaks
  for (let x = 0; x < s; x += 8) {
    g.fillStyle = `rgba(${18 + Math.random() * 20},${19 + Math.random() * 20},${17 + Math.random() * 18},${0.10 + Math.random() * 0.12})`;
    g.fillRect(x, 0, 4 + Math.random() * 4, s);
  }
  // damp patches
  for (let i = 0; i < 22; i++) {
    const x = Math.random() * s, y = Math.random() * s, r = 20 + Math.random() * 90;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, `rgba(12,14,13,${0.05 + Math.random() * 0.10})`);
    grd.addColorStop(1, 'rgba(12,14,13,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  // skirting shadow at bottom
  const lg = g.createLinearGradient(0, s * 0.72, 0, s);
  lg.addColorStop(0, 'rgba(0,0,0,0)'); lg.addColorStop(1, 'rgba(0,0,0,.55)');
  g.fillStyle = lg; g.fillRect(0, s * 0.72, s, s * 0.28);
  grain(g, s, 5000, 0.05);
}, 2.2, 1.2);

const wallBump = makeTex(256, (g, s) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, s, s);
  grain(g, s, 9000, 0.5);
}, 2.2, 1.2, false);

const floorTex = makeTex(512, (g, s) => {
  g.fillStyle = '#1d150f'; g.fillRect(0, 0, s, s);
  const boards = 8, bh = s / boards;
  for (let i = 0; i < boards; i++) {
    const y = i * bh, base = 20 + Math.random() * 13;
    g.fillStyle = `rgb(${base + 14},${base + 3},${base - 4})`;
    g.fillRect(0, y, s, bh - 1);
    for (let k = 0; k < 46; k++) {
      const yy = y + Math.random() * bh;
      g.strokeStyle = `rgba(${8 + Math.random() * 20},${6 + Math.random() * 14},${3 + Math.random() * 9},${0.10 + Math.random() * 0.18})`;
      g.lineWidth = 0.5 + Math.random();
      g.beginPath(); g.moveTo(0, yy);
      g.bezierCurveTo(s * 0.3, yy + (Math.random() - 0.5) * 4, s * 0.7, yy + (Math.random() - 0.5) * 4, s, yy + (Math.random() - 0.5) * 3);
      g.stroke();
    }
    g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, y + bh - 2, s, 2);
    const ex = Math.random() * s;
    g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(ex, y, 1.2, bh - 2);
  }
  grain(g, s, 7000, 0.035);
}, 3, 3);

const floorBump = makeTex(256, (g, s) => {
  g.fillStyle = '#7a7a7a'; g.fillRect(0, 0, s, s);
  grain(g, s, 12000, 0.6);
}, 3, 3, false);

const ceilTex = makeTex(256, (g, s) => {
  g.fillStyle = '#1c1e20'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 14; i++) {
    const x = Math.random() * s, y = Math.random() * s, r = 18 + Math.random() * 60;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, 'rgba(0,0,0,.18)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  grain(g, s, 4000, 0.05);
}, 3, 3);

const woodTex = makeTex(256, (g, s) => {
  g.fillStyle = '#2a1f17'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 60; i++) {
    const x = Math.random() * s;
    g.strokeStyle = `rgba(${12 + Math.random() * 24},${8 + Math.random() * 16},${4 + Math.random() * 10},${0.22 + Math.random() * 0.3})`;
    g.lineWidth = 0.7 + Math.random() * 2.2;
    g.beginPath(); g.moveTo(x, 0);
    g.bezierCurveTo(x + (Math.random() - 0.5) * 12, s * 0.35, x + (Math.random() - 0.5) * 12, s * 0.7, x + (Math.random() - 0.5) * 7, s);
    g.stroke();
  }
  grain(g, s, 4000, 0.05);
  const lg = g.createLinearGradient(0, 0, s, 0);
  lg.addColorStop(0, 'rgba(0,0,0,.28)'); lg.addColorStop(.5, 'rgba(255,235,205,.05)'); lg.addColorStop(1, 'rgba(0,0,0,.28)');
  g.fillStyle = lg; g.fillRect(0, 0, s, s);
}, 1, 1);

const fabricTex = makeTex(128, (g, s) => {
  g.fillStyle = '#8b877c'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < s; i += 2) { g.fillStyle = `rgba(255,255,255,${0.02 + Math.random() * 0.035})`; g.fillRect(i, 0, 1, s); }
  for (let i = 0; i < s; i += 2) { g.fillStyle = `rgba(0,0,0,${0.02 + Math.random() * 0.03})`; g.fillRect(0, i, s, 1); }
  grain(g, s, 2500, 0.05);
}, 4, 4);

const photoTex = makeTex(160, (g, s) => {
  const grd = g.createLinearGradient(0, 0, 0, s);
  grd.addColorStop(0, '#2c2519'); grd.addColorStop(1, '#0e0c08');
  g.fillStyle = grd; g.fillRect(0, 0, s, s);
  const rg = g.createRadialGradient(s * 0.5, s * 0.44, 2, s * 0.5, s * 0.5, s * 0.6);
  rg.addColorStop(0, 'rgba(200,172,124,.5)'); rg.addColorStop(1, 'rgba(50,40,28,0)');
  g.fillStyle = rg; g.fillRect(0, 0, s, s);
  g.fillStyle = 'rgba(24,19,13,.6)'; g.fillRect(0, s * 0.74, s, s * 0.26);
  g.fillStyle = 'rgba(16,12,8,.7)'; g.fillRect(s * 0.46, s * 0.18, s * 0.1, s * 0.6);
  grain(g, s, 1400, 0.09);
}, 1, 1);

/* ---------- materials ---------- */
const M = {
  wall: new THREE.MeshStandardMaterial({ map: wallTex, bumpMap: wallBump, bumpScale: 0.035, roughness: 0.96, metalness: 0 }),
  floor: new THREE.MeshStandardMaterial({ map: floorTex, bumpMap: floorBump, bumpScale: 0.05, roughness: 0.72, metalness: 0.05 }),
  ceil: new THREE.MeshStandardMaterial({ map: ceilTex, roughness: 1, metalness: 0 }),
  wood: new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.72, metalness: 0.06 }),
  doorWood: new THREE.MeshStandardMaterial({ map: woodTex, color: 0x8f8478, roughness: 0.62, metalness: 0.05 }),
  fabricTex: new THREE.MeshStandardMaterial({ map: fabricTex, color: 0x8f9aa6, roughness: 1 }),
  sheetTex: new THREE.MeshStandardMaterial({ map: fabricTex, color: 0xcfc8b8, roughness: 1 }),
  woodDark: new THREE.MeshStandardMaterial({ color: 0x241a12, roughness: 0.82 }),
  metal: new THREE.MeshStandardMaterial({ color: 0x8b8b86, roughness: 0.34, metalness: 0.9 }),
  metalDark: new THREE.MeshStandardMaterial({ color: 0x3a3a38, roughness: 0.5, metalness: 0.8 }),
  fabric: new THREE.MeshStandardMaterial({ color: 0x2b2f36, roughness: 1 }),
  sheet: new THREE.MeshStandardMaterial({ color: 0x9a978c, roughness: 1 }),
  paper: new THREE.MeshStandardMaterial({ color: 0xb8b2a2, roughness: 0.95 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x9fc4d4, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.34 }),
  black: new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 1 }),
  shade: new THREE.MeshStandardMaterial({ color: 0xd8c9a8, roughness: 0.85, emissive: 0x000000, emissiveIntensity: 1 }),
};

/* ---------- room ---------- */
const roomGroup = new THREE.Group();
scene.add(roomGroup);
const occluders = [];

function plane(w, h, mat, pos, rot) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(pos[0], pos[1], pos[2]);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  m.receiveShadow = true;
  return m;
}
function box(w, h, d, mat, pos, opts = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(pos[0], pos[1], pos[2]);
  m.castShadow = opts.cast !== false;
  m.receiveShadow = opts.recv !== false;
  if (opts.rot) m.rotation.set(opts.rot[0], opts.rot[1], opts.rot[2]);
  return m;
}

// floor + ceiling
const floor = plane(ROOM.w, ROOM.d, M.floor, [0, 0, 0], [-Math.PI / 2, 0, 0]);
roomGroup.add(floor); occluders.push(floor);
const ceil = plane(ROOM.w, ROOM.d, M.ceil, [0, ROOM.h, 0], [Math.PI / 2, 0, 0]);
roomGroup.add(ceil); occluders.push(ceil);

// walls (inward facing)
const walls = [
  // back wall is built in segments around the doorway (below)
  plane(ROOM.w, ROOM.h, M.wall, [0, ROOM.h / 2, HALF_D], [0, Math.PI, 0]),        // front (z+)
  plane(ROOM.d, ROOM.h, M.wall, [-HALF_W, ROOM.h / 2, 0], [0, Math.PI / 2, 0]),   // left  (x-)
  // right wall is built in segments around the window (below)
];
walls.forEach(w => { roomGroup.add(w); occluders.push(w); });

// skirting boards
const skirtH = 0.075;
roomGroup.add(box(ROOM.w, skirtH, 0.03, M.woodDark, [0, skirtH / 2, -HALF_D + 0.016], { cast: false }));
roomGroup.add(box(ROOM.w, skirtH, 0.03, M.woodDark, [0, skirtH / 2, HALF_D - 0.016], { cast: false }));
roomGroup.add(box(0.03, skirtH, ROOM.d, M.woodDark, [-HALF_W + 0.016, skirtH / 2, 0], { cast: false }));
roomGroup.add(box(0.03, skirtH, ROOM.d, M.woodDark, [HALF_W - 0.016, skirtH / 2, 0], { cast: false }));

// ceiling cable + bare bulb (weak)
roomGroup.add(box(0.012, 0.5, 0.012, M.metalDark, [0, ROOM.h - 0.25, 0], { cast: false }));
const bulbMat = new THREE.MeshStandardMaterial({ color: 0xffe0b0, emissive: 0xffbb77, emissiveIntensity: 0.6, roughness: 1 });
const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), bulbMat);
bulb.position.set(0, ROOM.h - 0.42, 0);
roomGroup.add(bulb);

/* ---------- small wall details ---------- */
const plasticMat = new THREE.MeshStandardMaterial({ color: 0xb9b3a4, roughness: 0.7 });
const switchG = new THREE.Group();
switchG.position.set(0.86, 1.26, -HALF_D + 0.012);
roomGroup.add(switchG);
switchG.add(box(0.09, 0.13, 0.018, plasticMat, [0, 0, 0], { cast: false }));
switchG.add(box(0.03, 0.055, 0.014, new THREE.MeshStandardMaterial({ color: 0x8d887c, roughness: 0.6 }), [0, 0.012, 0.014], { cast: false }));

const outletG = new THREE.Group();
outletG.position.set(HALF_W - 0.012, 0.32, 1.62);
outletG.rotation.y = -Math.PI / 2;
roomGroup.add(outletG);
outletG.add(box(0.075, 0.11, 0.012, plasticMat, [0, 0, 0], { cast: false }));

// wall clock (stuck at 3:07, and it never moves)
const clockFaceTex = makeTex(128, (g, s) => {
  g.fillStyle = '#cfc9ba'; g.beginPath(); g.arc(s / 2, s / 2, s / 2 - 2, 0, 7); g.fill();
  g.strokeStyle = '#3a3630'; g.lineWidth = 2; g.beginPath(); g.arc(s / 2, s / 2, s / 2 - 4, 0, 7); g.stroke();
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2;
    g.fillStyle = '#2a2722';
    g.fillRect(s / 2 + Math.cos(a) * (s / 2 - 12) - 1.5, s / 2 + Math.sin(a) * (s / 2 - 12) - 1.5, 3, 3);
  }
  g.strokeStyle = '#1d1a16'; g.lineWidth = 4; g.beginPath(); g.moveTo(s / 2, s / 2); g.lineTo(s / 2 + 22, s / 2 - 6); g.stroke();
  g.lineWidth = 3; g.beginPath(); g.moveTo(s / 2, s / 2); g.lineTo(s / 2 - 4, s / 2 - 34); g.stroke();
}, 1, 1);
const clockG = new THREE.Group();
clockG.position.set(0.34, 2.02, -HALF_D + 0.03);
roomGroup.add(clockG);
const clockBody = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 24), new THREE.MeshStandardMaterial({ color: 0x22201c, roughness: 0.6 }));
clockBody.rotation.x = Math.PI / 2;
clockG.add(clockBody);
const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.135, 24), new THREE.MeshStandardMaterial({ map: clockFaceTex, roughness: 0.5 }));
clockFace.position.z = 0.022;
clockG.add(clockFace);

/* ---------- lights ---------- */
const bounce = new THREE.PointLight(0x6a7f96, 1.4, 2.6, 2);
scene.add(bounce);
const ambient = new THREE.AmbientLight(0x39485c, 0.85);
scene.add(ambient);

const ceilingLight = new THREE.PointLight(0xffb877, 7.0, 9, 1.8);
ceilingLight.position.set(0, ROOM.h - 0.45, 0);
ceilingLight.castShadow = false;
scene.add(ceilingLight);

const flash = new THREE.SpotLight(0xfff2dc, 42, 18, 0.47, 0.72, 1.1);
flash.castShadow = true;
flash.shadow.mapSize.set(1024, 1024);
flash.shadow.camera.near = 0.15;
flash.shadow.camera.far = 14;
flash.shadow.bias = -0.0016;
flash.shadow.radius = 3;
scene.add(flash);
const flashTarget = new THREE.Object3D();
scene.add(flashTarget);
flash.target = flashTarget;

// right wall segments around the window opening
function rightSeg(h, cz, cy) {
  const m = plane(h, cz, M.wall, [HALF_W, cy, 0], [0, -Math.PI / 2, 0]);
  return m;
}
function rightWall(w, h, cz, cy) {
  const m = plane(w, h, M.wall, [HALF_W, cy, cz], [0, -Math.PI / 2, 0]);
  roomGroup.add(m); occluders.push(m);
}
rightWall(0.175 + HALF_D, ROOM.h, (-HALF_D + 0.175) / 2, ROOM.h / 2);
rightWall(HALF_D - 1.325, ROOM.h, (1.325 + HALF_D) / 2, ROOM.h / 2);
rightWall(1.15, 0.92, 0.75, 0.46);
rightWall(1.15, ROOM.h - 2.12, 0.75, 2.12 + (ROOM.h - 2.12) / 2);

/* ---------- furniture ---------- */
const furniture = new THREE.Group();
roomGroup.add(furniture);

// --- bed (left wall) ---
const bedG = new THREE.Group();
bedG.position.set(-1.85, 0, -0.2);
furniture.add(bedG);
[[-0.64, -0.9], [0.64, -0.9], [-0.64, 0.9], [0.64, 0.9]].forEach(([x, z]) => {
  bedG.add(box(0.08, 0.24, 0.08, M.woodDark, [x, 0.12, z]));
});
bedG.add(box(1.44, 0.13, 2.02, M.wood, [0, 0.30, 0]));           // rail
bedG.add(box(1.30, 0.20, 1.86, M.fabric, [0, 0.45, 0]));         // mattress
const duvetGeo = new THREE.PlaneGeometry(1.40, 1.55, 22, 26);
const dp = duvetGeo.attributes.position;
for (let i = 0; i < dp.count; i++) {
  const x = dp.getX(i), y = dp.getY(i);
  dp.setZ(i, Math.sin(x * 6.5) * 0.016 + Math.cos(y * 4.5) * 0.018 + Math.sin((x + y) * 10) * 0.007);
}
duvetGeo.computeVertexNormals();
const duvet = new THREE.Mesh(duvetGeo, new THREE.MeshStandardMaterial({ map: fabricTex, color: 0x7c8794, roughness: 1, side: THREE.DoubleSide }));
duvet.rotation.x = -Math.PI / 2;
duvet.position.set(0, 0.585, 0.18);
duvet.castShadow = true; duvet.receiveShadow = true;
bedG.add(duvet);
// folded-back sheet edge
const fold = box(1.30, 0.05, 0.22, M.fabricTex, [0, 0.60, -0.42], { rot: [0.12, 0, 0] });
bedG.add(fold);
function pillow(x, z, ry) {
  const g = new THREE.SphereGeometry(0.30, 18, 12);
  const pa = g.attributes.position;
  for (let i = 0; i < pa.count; i++) pa.setY(i, pa.getY(i) * 0.30);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, M.sheetTex);
  m.scale.set(1.05, 1, 0.72);
  m.position.set(x, 0.60, z);
  m.rotation.y = ry || 0;
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
bedG.add(pillow(-0.3, -0.64, 0.05), pillow(0.32, -0.66, -0.06));
bedG.add(box(1.46, 0.92, 0.08, M.woodDark, [0, 0.46, -1.03]));   // headboard
occluders.push(bedG.children[4], bedG.children[5]);

// --- nightstand ---
const nightstand = new THREE.Group();
nightstand.position.set(-2.22, 0, 1.42);
furniture.add(nightstand);
nightstand.add(box(0.5, 0.52, 0.5, M.wood, [0, 0.26, 0]));
nightstand.add(box(0.44, 0.03, 0.44, M.woodDark, [0, 0.53, 0], { cast: false }));
occluders.push(nightstand.children[0]);

// --- desk (right wall) ---
const desk = new THREE.Group();
desk.position.set(1.92, 0, 0.75);
furniture.add(desk);
desk.add(box(0.66, 0.05, 1.32, M.wood, [0, 0.74, 0]));                // top
desk.add(box(0.05, 0.74, 0.05, M.woodDark, [-0.26, 0.37, -0.58]));
desk.add(box(0.05, 0.74, 0.05, M.woodDark, [-0.26, 0.37, 0.58]));
desk.add(box(0.05, 0.74, 0.05, M.woodDark, [0.26, 0.37, -0.58]));
desk.add(box(0.05, 0.74, 0.05, M.woodDark, [0.26, 0.37, 0.58]));
desk.add(box(0.6, 0.34, 0.5, M.woodDark, [0, 0.55, 0.34]));           // drawer box
occluders.push(desk.children[0]);

// --- wardrobe (back wall) ---
const wardrobe = new THREE.Group();
wardrobe.position.set(-1.25, 0, -1.72);
furniture.add(wardrobe);
wardrobe.add(box(1.5, 2.02, 0.56, M.wood, [0, 1.01, 0]));
wardrobe.add(box(1.56, 0.05, 0.6, M.woodDark, [0, 2.03, 0], { cast: false }));
occluders.push(wardrobe.children[0]);

// --- picture frame (left wall above bed) ---
const picture = new THREE.Group();
picture.position.set(-HALF_W + 0.03, 1.62, -0.25);
picture.rotation.y = Math.PI / 2;
roomGroup.add(picture);
picture.add(box(0.56, 0.72, 0.03, M.woodDark, [0, 0, 0]));
const photo = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.62), new THREE.MeshStandardMaterial({ map: photoTex, roughness: 0.55, metalness: 0.05, emissive: 0x0a0906, emissiveMap: photoTex, emissiveIntensity: 0.12 }));
photo.position.set(0, 0, 0.023);
picture.add(photo);

/* ---------- window + curtains (right wall, real opening) ---------- */
const WIN = { z0: 0.175, z1: 1.325, y0: 0.92, y1: 2.12 };
const winCz = (WIN.z0 + WIN.z1) / 2, winW = WIN.z1 - WIN.z0;
const winH = WIN.y1 - WIN.y0, winCy = (WIN.y0 + WIN.y1) / 2;

const skyTex = makeTex(256, (g, s) => {
  const grd = g.createLinearGradient(0, 0, 0, s);
  grd.addColorStop(0, '#080f1a'); grd.addColorStop(0.6, '#0a1523'); grd.addColorStop(1, '#04080d');
  g.fillStyle = grd; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 70; i++) {
    g.fillStyle = `rgba(${140 + Math.random() * 90},${160 + Math.random() * 70},${190 + Math.random() * 55},${Math.random() * 0.45})`;
    g.fillRect(Math.random() * s, Math.random() * s * 0.6, 1, 1);
  }
  for (let i = 0; i < 18; i++) {
    const x = Math.random() * s, y = s * (0.55 + Math.random() * 0.4);
    g.fillStyle = `rgba(${210 + Math.random() * 45},${150 + Math.random() * 60},${80 + Math.random() * 60},${0.10 + Math.random() * 0.22})`;
    g.fillRect(x, y, 2 + Math.random() * 3, 2 + Math.random() * 3);
  }
}, 1, 1);
const skyMat = new THREE.MeshStandardMaterial({ map: skyTex, emissive: 0xffffff, emissiveMap: skyTex, emissiveIntensity: 0.22, roughness: 1, fog: false });
const sky = new THREE.Mesh(new THREE.PlaneGeometry(winW + 1.6, winH + 1.6), skyMat);
sky.position.set(HALF_W + 0.62, winCy, winCz);
sky.rotation.y = -Math.PI / 2;
scene.add(sky);

// the building across the street: a dark slab with a few lit windows
const across = new THREE.Group();
across.position.set(HALF_W + 2.6, 0, winCz);
scene.add(across);
const slab = box(0.3, 6, 5, new THREE.MeshStandardMaterial({ color: 0x0b0f14, roughness: 1 }), [0, 3, 0], { cast: false });
slab.material.fog = false;
across.add(slab);
for (let i = 0; i < 6; i++) {
  const lit = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.3), new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? 0x4a3a22 : 0x24303c, fog: false }));
  lit.position.set(-0.16, 1.2 + Math.random() * 3.2, -1.6 + Math.random() * 3.2);
  lit.rotation.y = -Math.PI / 2;
  across.add(lit);
}

// frame around the opening (world space, x = wall plane)
const frameMatW = new THREE.MeshStandardMaterial({ color: 0x1b1712, roughness: 0.82 });
const fT = 0.07;
roomGroup.add(box(0.12, fT, winW + fT * 2, frameMatW, [HALF_W - 0.03, WIN.y1 + fT / 2, winCz], { cast: false }));
roomGroup.add(box(0.12, fT, winW + fT * 2, frameMatW, [HALF_W - 0.03, WIN.y0 - fT / 2, winCz], { cast: false }));
roomGroup.add(box(0.12, winH + fT * 2, fT, frameMatW, [HALF_W - 0.03, winCy, WIN.z0 - fT / 2], { cast: false }));
roomGroup.add(box(0.12, winH + fT * 2, fT, frameMatW, [HALF_W - 0.03, winCy, WIN.z1 + fT / 2], { cast: false }));
roomGroup.add(box(0.07, winH, 0.035, frameMatW, [HALF_W - 0.02, winCy, winCz], { cast: false }));
roomGroup.add(box(0.07, 0.035, winW, frameMatW, [HALF_W - 0.02, winCy, winCz], { cast: false }));
// sill
roomGroup.add(box(0.22, 0.05, winW + 0.2, frameMatW, [HALF_W - 0.11, WIN.y0 - 0.09, winCz], { cast: false }));
// dirty glass
const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(winW, winH), new THREE.MeshStandardMaterial({ color: 0x9fb4c4, roughness: 0.35, metalness: 0.1, transparent: true, opacity: 0.10 }));
winGlass.position.set(HALF_W + 0.01, winCy, winCz);
winGlass.rotation.y = -Math.PI / 2;
roomGroup.add(winGlass);

// curtain rod
const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, winW + 0.7, 10), M.metalDark);
rod.rotation.x = Math.PI / 2;
rod.position.set(HALF_W - 0.14, WIN.y1 + 0.2, winCz);
roomGroup.add(rod);

function curtainPanel(sign) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x211d19, roughness: 1, side: THREE.DoubleSide });
  const geo = new THREE.PlaneGeometry(0.66, winH + 0.46, 10, 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    p.setZ(i, Math.sin(x * 20) * 0.03);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  g.add(m);
  g.rotation.y = -Math.PI / 2;
  g.userData.sign = sign;
  return g;
}
const curtainL = curtainPanel(-1), curtainR = curtainPanel(1);
curtainL.position.set(HALF_W - 0.10, winCy, winCz - 0.33);
curtainR.position.set(HALF_W - 0.10, winCy, winCz + 0.33);
roomGroup.add(curtainL, curtainR);

/* ---------- back wall with doorway + hall behind ---------- */
const DOOR = { x: 1.5, w: 0.86, h: 2.04 };
const doorL = DOOR.x - DOOR.w / 2, doorR = DOOR.x + DOOR.w / 2;

function wallSeg(w, h, cx, cy) {
  const m = plane(w, h, M.wall, [cx, cy, -HALF_D], [0, 0, 0]);
  roomGroup.add(m); occluders.push(m);
  return m;
}
wallSeg(doorL + HALF_W, ROOM.h, (-HALF_W + doorL) / 2, ROOM.h / 2);          // left of door
wallSeg(HALF_W - doorR, ROOM.h, (doorR + HALF_W) / 2, ROOM.h / 2);           // right of door
wallSeg(DOOR.w, ROOM.h - DOOR.h, DOOR.x, DOOR.h + (ROOM.h - DOOR.h) / 2);    // above door

// door frame
const frameWood = new THREE.MeshStandardMaterial({ color: 0x1e1812, roughness: 0.85 });
roomGroup.add(box(0.07, DOOR.h + 0.06, 0.13, frameWood, [doorL - 0.035, (DOOR.h + 0.06) / 2, -HALF_D + 0.03], { cast: false }));
roomGroup.add(box(0.07, DOOR.h + 0.06, 0.13, frameWood, [doorR + 0.035, (DOOR.h + 0.06) / 2, -HALF_D + 0.03], { cast: false }));
roomGroup.add(box(DOOR.w + 0.14, 0.07, 0.13, frameWood, [DOOR.x, DOOR.h + 0.035, -HALF_D + 0.03], { cast: false }));

// the hall beyond the door: an unlit box so the doorway reads as pure black
const hallMat = new THREE.MeshStandardMaterial({ color: 0x020203, roughness: 1, side: THREE.BackSide });
const hall = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.72, 1.7), hallMat);
hall.position.set(DOOR.x, ROOM.h / 2, -HALF_D - 0.87);
roomGroup.add(hall);
const hallFloor = plane(2.2, 1.7, new THREE.MeshStandardMaterial({ color: 0x0a0a0b, roughness: 1 }), [DOOR.x, 0.001, -HALF_D - 0.87], [-Math.PI / 2, 0, 0]);
roomGroup.add(hallFloor);

/* ---------- changeable objects ---------- */
const objects = [];
const pickables = [];

function registerPick(obj, group) {
  group.traverse(n => {
    if (n.isMesh) { n.userData.objId = obj.id; pickables.push(n); }
  });
}

function addObject(cfg) {
  const obj = Object.assign({
    state: 0, t: 0, timer: 0, counted: false, seen: false, lastChange: -999, cool: 0,
  }, cfg);
  objects.push(obj);
  registerPick(obj, obj.group);
  obj.group.traverse(n => { if (n.isMesh) n.userData.owner = obj.id; });
  return obj;
}
function worldCenter(obj) {
  const v = new THREE.Vector3();
  obj.group.getWorldPosition(v);
  v.y += (obj.hitY !== undefined ? obj.hitY : 0.0);
  return v;
}

/* 1 — باب الأوضة */
const doorPivot = new THREE.Group();
doorPivot.position.set(doorL + 0.02, 0, -HALF_D + 0.055);
roomGroup.add(doorPivot);
const doorPanel = box(DOOR.w - 0.02, DOOR.h - 0.02, 0.045, M.doorWood, [DOOR.w / 2, DOOR.h / 2, 0]);
doorPanel.castShadow = true;
doorPivot.add(doorPanel);
// panel detail
const panelMat = new THREE.MeshStandardMaterial({ color: 0x1b1510, roughness: 0.8 });
doorPivot.add(box(DOOR.w - 0.26, 0.66, 0.014, panelMat, [DOOR.w / 2, DOOR.h * 0.63, 0.028], { cast: false }));
doorPivot.add(box(DOOR.w - 0.26, 0.66, 0.014, panelMat, [DOOR.w / 2, DOOR.h * 0.28, 0.028], { cast: false }));
doorPivot.add(box(DOOR.w - 0.18, 0.02, 0.018, M.woodDark, [DOOR.w / 2, DOOR.h * 0.47, 0.03], { cast: false }));
const handle = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), M.metal);
handle.position.set(DOOR.w - 0.12, 1.02, 0.05);
doorPivot.add(handle);
doorPivot.add(box(0.05, 0.05, 0.03, M.metalDark, [DOOR.w - 0.12, 1.02, 0.03], { cast: false }));

const objDoor = addObject({
  id: 'door', ar: 'الباب', group: doorPivot, hitY: 1.0,
  apply(t) { doorPivot.rotation.y = -1.32 * t; },
});

/* 2 — باب الدولاب */
const wdPivot = new THREE.Group();
wdPivot.position.set(-0.5, 0, -1.43);
roomGroup.add(wdPivot);
const wdPanel = box(0.74, 1.96, 0.035, M.wood, [-0.37, 1.0, 0]);
wdPivot.add(wdPanel);
wdPivot.add(box(0.6, 1.5, 0.012, M.woodDark, [-0.37, 1.0, 0.024], { cast: false }));
const wdHandle = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), M.metal);
wdHandle.position.set(-0.06, 1.05, 0.045);
wdPivot.add(wdHandle);
// the dark inside of the wardrobe
const wdInside = plane(1.4, 1.9, new THREE.MeshStandardMaterial({ color: 0x080809, roughness: 1 }), [-1.25, 1.02, -1.46], [0, 0, 0]);
roomGroup.add(wdInside);
// hanging clothes hint
const clothMat = new THREE.MeshStandardMaterial({ color: 0x171a1e, roughness: 1 });
for (let i = 0; i < 5; i++) {
  const c = box(0.16, 0.9, 0.04, clothMat, [-1.9 + i * 0.24, 1.15, -1.5], { cast: false });
  roomGroup.add(c);
}

const objWardrobe = addObject({
  id: 'wardrobe', ar: 'الدولاب', group: wdPivot, hitY: 1.0,
  apply(t) { wdPivot.rotation.y = 1.15 * t; },
});

/* 3 — الكرسي */
const chair = new THREE.Group();
chair.position.set(1.22, 0, 0.75);
chair.rotation.y = Math.PI / 2;
furniture.add(chair);
chair.add(box(0.46, 0.05, 0.46, M.wood, [0, 0.45, 0]));
chair.add(box(0.46, 0.5, 0.05, M.wood, [0, 0.7, -0.205]));
[[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]].forEach(([x, z]) => {
  chair.add(box(0.04, 0.45, 0.04, M.woodDark, [x, 0.225, z]));
});
occluders.push(chair.children[0]);

const objChair = addObject({
  id: 'chair', ar: 'الكرسي', group: chair, hitY: 0.5,
  apply(t) {
    chair.position.set(1.22 - 0.62 * t, 0, 0.75 - 0.45 * t);
    chair.rotation.y = Math.PI / 2 + 2.25 * t;
    chair.rotation.z = 0.05 * t;
  },
});

/* 4 — الستارة */
const objCurtain = addObject({
  id: 'curtain', ar: 'الستارة', group: curtainL, hitY: 0.1,
  apply(t) {
    curtainL.position.z = winCz - 0.33 - 0.34 * t;
    curtainL.scale.x = 1 - 0.48 * t;
    curtainR.position.z = winCz + 0.33 + 0.34 * t;
    curtainR.scale.x = 1 - 0.48 * t;
  },
});
// curtainR is part of the same change
objCurtain.extra = curtainR;
curtainR.traverse(n => { if (n.isMesh) { n.userData.objId = 'curtain'; pickables.push(n); } });

/* 5 — الصورة */
const objPicture = addObject({
  id: 'picture', ar: 'الصورة', group: picture, hitY: 0,
  apply(t) { picture.rotation.set(0, Math.PI / 2, 0.26 * t); },
});

/* 6 — الكتاب على المكتب */
const book = new THREE.Group();
book.position.set(1.92, 0.79, 0.36);
book.rotation.y = 0.15;
furniture.add(book);
const bookCoverMat = new THREE.MeshStandardMaterial({ color: 0x4a2b26, roughness: 0.9 });
book.add(box(0.17, 0.02, 0.24, bookCoverMat, [0, 0.01, 0]));
book.add(box(0.165, 0.03, 0.23, M.paper, [0, 0.03, 0]));
const bookLid = new THREE.Group();
bookLid.position.set(-0.085, 0.045, 0);
book.add(bookLid);
bookLid.add(box(0.17, 0.015, 0.24, bookCoverMat, [0.085, 0, 0]));
const objBook = addObject({
  id: 'book', ar: 'الكتاب', group: book, hitY: 0.05,
  apply(t) {
    bookLid.rotation.z = 1.72 * t;
    book.position.set(1.92 + 0.05 * t, 0.79, 0.36 - 0.04 * t);
    book.rotation.y = 0.15 + 0.5 * t;
  },
});

/* 7 — الكوباية */
const glassG = new THREE.Group();
glassG.position.set(-2.22, 0.545, 1.34);
furniture.add(glassG);
const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.036, 0.115, 14, 1, true), M.glass);
cup.position.y = 0.058;
glassG.add(cup);
const cupBottom = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.008, 14), M.glass);
cupBottom.position.y = 0.004;
glassG.add(cupBottom);
const waterMat = new THREE.MeshStandardMaterial({ color: 0x223a44, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.55 });
const water = new THREE.Mesh(new THREE.CylinderGeometry(0.039, 0.034, 0.07, 14), waterMat);
water.position.y = 0.035;
glassG.add(water);

const objGlass = addObject({
  id: 'glass', ar: 'الكوباية', group: glassG, hitY: 0.05,
  apply(t) {
    glassG.rotation.z = 1.52 * t;
    glassG.rotation.x = 0.15 * t;
    glassG.position.set(-2.22 + 0.06 * t, 0.545 - 0.0 * t, 1.34 + 0.03 * t);
  },
});

/* 8 — لمبة المكتب */
const lampG = new THREE.Group();
lampG.position.set(1.92, 0.765, 0.02);
furniture.add(lampG);
const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.025, 16), M.metalDark);
lampBase.position.y = 0.012;
lampG.add(lampBase);
lampG.add(box(0.016, 0.30, 0.016, M.metalDark, [0, 0.16, 0]));
lampG.add(box(0.016, 0.02, 0.14, M.metalDark, [0, 0.30, 0.05], { cast: false }));
const shade = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.15, 18, 1, true), new THREE.MeshStandardMaterial({ color: 0xcbb896, roughness: 0.9, side: THREE.DoubleSide, emissive: 0x000000 }));
shade.position.set(0, 0.27, 0.10);
shade.rotation.x = 2.55;
lampG.add(shade);
const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffcf90, emissiveIntensity: 0.0 }));
lampBulb.position.set(0, 0.245, 0.10);
lampG.add(lampBulb);
const lampLight = new THREE.PointLight(0xffc07a, 0, 3.4, 1.7);
lampLight.position.set(0, 0.24, 0.11);
lampG.add(lampLight);

const objLamp = addObject({
  id: 'lamp', ar: 'اللمبة', group: lampG, hitY: 0.3,
  apply(t) {
    const flick = t > 0.5 ? (0.82 + Math.sin(performance.now() * 0.02) * 0.12 + Math.random() * 0.06) : 0;
    lampLight.intensity = 3.0 * t * flick;
    shade.material.emissive.setRGB(0.85 * t, 0.66 * t, 0.40 * t);
    shade.material.emissiveIntensity = t * 1.5;
    lampBulb.material.emissiveIntensity = t * 2.2;
  },
});

/* ---------- static dressing ---------- */
// papers + pen on the desk
const paperMat = new THREE.MeshStandardMaterial({ color: 0x8f8a7e, roughness: 0.95 });
for (let i = 0; i < 3; i++) {
  const p = plane(0.21, 0.29, paperMat, [1.92 + (Math.random() - 0.5) * 0.06, 0.766 + i * 0.004, 0.62 + (Math.random() - 0.5) * 0.06], [-Math.PI / 2, 0, Math.random() * 0.5]);
  furniture.add(p);
}
// mug
const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.095, 14), new THREE.MeshStandardMaterial({ color: 0x2e3a3a, roughness: 0.6 }));
mug.position.set(1.95, 0.81, 1.06);
mug.castShadow = true;
furniture.add(mug);
// phone charger cable on the floor
const cableCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(1.5, 0.02, 1.3), new THREE.Vector3(1.1, 0.015, 1.5),
  new THREE.Vector3(0.6, 0.015, 1.35), new THREE.Vector3(0.2, 0.02, 1.6),
]);
const cable = new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 40, 0.008, 6, false), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.8 }));
furniture.add(cable);
// rug
const rug = plane(1.7, 1.2, new THREE.MeshStandardMaterial({ color: 0x22252a, roughness: 1 }), [0.1, 0.004, 0.35], [-Math.PI / 2, 0, 0.1]);
furniture.add(rug);
// a chair-sized shadow anchor: slippers by the bed
const slipperMat = new THREE.MeshStandardMaterial({ color: 0x1c1a18, roughness: 1 });
[[-1.1, 1.15], [-0.95, 1.28]].forEach(([x, z]) => {
  const s = box(0.1, 0.03, 0.24, slipperMat, [x, 0.015, z], { cast: false });
  furniture.add(s);
});


/* ---------- audio (no music: room tone, creaks, breath, footsteps) ---------- */
const audio = {
  ctx: null, master: null, tone: null, muted: false,
  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.9;
    this.master.connect(this.ctx.destination);
    // room tone: filtered noise, the sound of an empty flat at night
    const len = 3 * this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.2;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 320; lp.Q.value = 0.6;
    const g = this.ctx.createGain(); g.gain.value = 0.22;
    src.connect(lp); lp.connect(g); g.connect(this.master);
    src.start();
    this.tone = g;
  },
  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
  noiseBurst({ dur = 0.5, type = 'bandpass', freq = 800, q = 1.2, gain = 0.2, pan = 0, sweepTo = null }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = this.ctx.createBufferSource(); s.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(Math.max(40, sweepTo), t0 + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + Math.min(0.04, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    const p = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    if (p) { p.pan.value = Math.max(-1, Math.min(1, pan)); s.connect(f); f.connect(g); g.connect(p); p.connect(this.master); }
    else { s.connect(f); f.connect(g); g.connect(this.master); }
    s.start(t0); s.stop(t0 + dur + 0.02);
  },
  thump(freq = 55, gain = 0.3, dur = 0.28) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const o = this.ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(freq, t0);
    o.frequency.exponentialRampToValueAtTime(freq * 0.55, t0 + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    o.connect(g); g.connect(this.master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  },
  creak(pan = 0, strong = true) {
    this.noiseBurst({ dur: strong ? 1.15 : 0.7, type: 'bandpass', freq: strong ? 520 : 900, q: 3.2, gain: strong ? 0.16 : 0.09, pan, sweepTo: strong ? 1500 : 700 });
    if (strong) this.thump(70, 0.12, 0.5);
  },
  step() { this.noiseBurst({ dur: 0.13, type: 'lowpass', freq: 420, q: 0.7, gain: 0.06, pan: (Math.random() - 0.5) * 0.3 }); },
  miss() { this.thump(48, 0.4, 0.9); this.noiseBurst({ dur: 1.4, type: 'lowpass', freq: 260, q: 0.8, gain: 0.1, sweepTo: 90 }); },
  breath(strength) {
    this.noiseBurst({ dur: 1.5, type: 'bandpass', freq: 420 + strength * 260, q: 0.9, gain: 0.02 + strength * 0.06, pan: (Math.random() - 0.5) * 0.5, sweepTo: 300 });
  },
  endSting() { this.thump(38, 0.5, 2.2); this.noiseBurst({ dur: 2.4, type: 'lowpass', freq: 200, q: 0.7, gain: 0.12, sweepTo: 60 }); },
};

/* ---------- state ---------- */
const SAVE_KEY = 'layla_night_v1';
const state = { night: 1, missed: 0, step: 0, running: false, ending: false, changeTimer: 12, beatTimer: 1.2, visTimer: 0, stepPulse: 0 };
try {
  const raw = localStorage.getItem(SAVE_KEY);
  if (raw) { const s = JSON.parse(raw); if (s && s.night) { state.night = s.night; state.missed = s.missed || 0; } }
} catch (e) {}
const LAST_KEY = 'layla_last_v1';
function save() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ night: state.night, missed: state.missed }));
    localStorage.setItem(LAST_KEY, String(Date.now()));
  } catch (e) {}
}

/* the house keeps going while the app is closed: it reads the device clock */
let offlineNote = '';
function applyOffline() {
  let last = 0;
  try { last = Number(localStorage.getItem(LAST_KEY) || 0); } catch (e) {}
  if (!last) return;
  const mins = (Date.now() - last) / 60000;
  if (mins < 6) return;
  const n = Math.min(4, Math.max(1, Math.floor(mins / 8)));
  const shuffled = objects.slice().sort(() => Math.random() - 0.5);
  for (let i = 0; i < n; i++) {
    shuffled[i].state = 1; shuffled[i].t = 1; shuffled[i].timer = 0; shuffled[i].counted = false;
  }
  state.missed += Math.min(7, Math.floor(mins / 22));
  state.step = Math.min(8, state.step + Math.min(4, Math.floor(mins / 25)));
  const hrs = mins / 60;
  offlineNote = hrs >= 1.5
    ? 'قعدت بعيد كتير. البيت مش استنى.'
    : 'وانت مش هنا، حاجات اتغيرت.';
}

const el = {
  nightNum: document.getElementById('nightNum'),
  missedNum: document.getElementById('missedNum'),
  cross: document.getElementById('cross'),
  prompt: document.getElementById('prompt'),
  act: document.getElementById('act'),
  hud: document.getElementById('hud'),
  intro: document.getElementById('intro'),
  nightEnd: document.getElementById('nightEnd'),
  endTitle: document.getElementById('endTitle'),
  endSub: document.getElementById('endSub'),
  flash: document.getElementById('flash'),
  grain: document.getElementById('grain'),
  vignette: document.getElementById('vignette'),
  mute: document.getElementById('mute'),
  joyBase: document.getElementById('joyBase'),
  joyKnob: document.getElementById('joyKnob'),
  toast: document.getElementById('toast'),
};

function hud() {
  el.nightNum.textContent = state.night;
  el.missedNum.textContent = state.missed;
}
hud();

function changeInterval() { return Math.max(5.5, 13.5 - state.night * 1.15) + Math.random() * 3; }
function missAfter() { return Math.max(9, 17 - state.night * 1.2); }

/* ---------- presence ---------- */
const camDir = new THREE.Vector3();
const camRight = new THREE.Vector3();
const ray = new THREE.Raycaster();

function panFor(pos) {
  camRight.set(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
  const v = pos.clone().sub(camera.position).normalize();
  return Math.max(-1, Math.min(1, v.dot(camRight) * 1.4));
}

function isSeen(obj) {
  const p = worldCenter(obj);
  const d = p.distanceTo(camera.position);
  if (d > 9) return false;
  camDir.set(0, 0, -1).applyQuaternion(camera.quaternion);
  const dir = p.clone().sub(camera.position).normalize();
  if (dir.dot(camDir) < 0.55) return false;              // roughly outside the view cone
  ray.set(camera.position, dir);
  ray.far = d - 0.15;
  const occ = ray.intersectObjects(occluders, false).filter(h => h.object.userData.owner !== obj.id);
  return occ.length === 0;
}

function breakObject(o) {
  if (o.state === 1) return;
  o.state = 1; o.timer = 0; o.counted = false; o.lastChange = performance.now() / 1000;
  audio.creak(panFor(worldCenter(o)), true);
  state.stepPulse = 1;
}
function restoreObject(o) {
  if (o.state !== 1) return;
  o.state = 0; o.timer = 0; o.counted = false;
  state.step = Math.max(0, state.step - 1);
  audio.creak(panFor(worldCenter(o)), false);
  hud();
}

/* ---------- night look ---------- */
function applyNightLook() {
  const n = state.night;
  const p = state.step / 10;
  scene.fog.density = 0.062 + Math.min(0.055, n * 0.004) + p * 0.055;
  ceilingLight.intensity = Math.max(0.5, 3.0 - n * 0.28) * (1 - p * 0.35);
  bulbMat.emissiveIntensity = Math.max(0.15, 0.55 - n * 0.04) * (1 - p * 0.4);
  ambient.intensity = 0.42 - Math.min(0.22, n * 0.03);
  el.grain.style.opacity = (0.09 + p * 0.16).toFixed(3);
}

function endNight() {
  if (state.ending) return;
  state.ending = true; state.running = false;
  audio.endSting();
  el.flash.style.opacity = '1';
  setTimeout(() => {
    state.night += 1;
    state.step = 0;
    objects.forEach(o => { o.state = 0; o.counted = false; o.timer = 0; o.t = 0; });
    save(); hud(); applyNightLook();
    el.endTitle.textContent = `الليلة ${state.night - 1} خلصت`;
    el.endSub.textContent = `البيت بقى أسوأ. الليلة ${state.night} مستنياك.`;
    el.nightEnd.classList.remove('hide');
    setTimeout(() => {
      el.nightEnd.classList.add('hide');
      el.flash.style.opacity = '0';
      state.ending = false;
      startNight();
    }, 3400);
  }, 1800);
}

function startNight() {
  state.running = true;
  state.changeTimer = 6 + Math.random() * 4;
  if (state.night >= 3) {
    // the house starts the night already changed
    const shuffled = objects.slice().sort(() => Math.random() - 0.5);
    const pre = Math.min(2, Math.floor(state.night / 3));
    for (let i = 0; i < pre; i++) { shuffled[i].state = 1; shuffled[i].timer = 0; shuffled[i].counted = false; }
  }
  applyNightLook();
  hud();
}

/* ---------- interaction ---------- */
let targetObj = null;
function updateTarget() {
  ray.setFromCamera(new THREE.Vector2(0, 0), camera);
  ray.far = 3.0;
  const hits = ray.intersectObjects(pickables, false);
  let found = null;
  if (hits.length) {
    const h = hits[0];
    const id = h.object.userData.objId;
    const occ = ray.intersectObjects(occluders, false).filter(x => x.object.userData.owner !== id);
    if (!occ.length || occ[0].distance > h.distance - 0.02) {
      const o = objects.find(x => x.id === id);
      if (o && o.state === 1) found = o;
    }
  }
  if (found !== targetObj) setTarget(found);
}
function setTarget(found) {
  targetObj = found;
  const on = !!found;
  el.cross.classList.toggle('on', on);
  el.prompt.classList.toggle('on', on);
  el.act.classList.toggle('on', on);
}

el.act.addEventListener('pointerdown', (e) => {
  e.preventDefault(); e.stopPropagation();
  if (targetObj) { restoreObject(targetObj); setTarget(null); }
});

/* ---------- controls ---------- */
const look = { id: null, x: 0, y: 0 };
const joy = { id: null, ox: 0, oy: 0, dx: 0, dy: 0 };
const keys = {};
const R_JOY = 46;

window.addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; });
window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

function onDown(e) {
  if (e.target === el.act || e.target === el.mute || e.target.closest('.screen')) return;
  if (joy.id === null && e.clientX < window.innerWidth * 0.46) {
    joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; joy.dx = 0; joy.dy = 0;
    el.joyBase.style.left = e.clientX + 'px';
    el.joyBase.style.top = e.clientY + 'px';
    el.joyBase.classList.add('on');
    el.joyKnob.style.transform = 'translate(0px,0px)';
  } else if (look.id === null) {
    look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY;
  }
}
function onMove(e) {
  if (e.pointerId === joy.id) {
    let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy;
    const len = Math.hypot(dx, dy);
    if (len > R_JOY) { dx = dx / len * R_JOY; dy = dy / len * R_JOY; }
    joy.dx = dx / R_JOY; joy.dy = dy / R_JOY;
    el.joyKnob.style.transform = `translate(${dx}px,${dy}px)`;
  } else if (e.pointerId === look.id) {
    const dx = e.clientX - look.x, dy = e.clientY - look.y;
    look.x = e.clientX; look.y = e.clientY;
    player.yaw -= dx * 0.0035;
    player.pitch -= dy * 0.0030;
    player.pitch = Math.max(-1.15, Math.min(1.05, player.pitch));
  }
}
function onUp(e) {
  if (e.pointerId === joy.id) { joy.id = null; joy.dx = joy.dy = 0; el.joyBase.classList.remove('on'); }
  if (e.pointerId === look.id) look.id = null;
}
window.addEventListener('pointerdown', onDown, { passive: false });
window.addEventListener('pointermove', onMove, { passive: false });
window.addEventListener('pointerup', onUp);
window.addEventListener('pointercancel', onUp);

/* ---------- collision ---------- */
const solids = [
  { x0: -2.58, x1: -1.12, z0: -1.22, z1: 0.82 },   // bed
  { x0: -2.49, x1: -1.95, z0: 1.15, z1: 1.69 },    // nightstand
  { x0: 1.57, x1: 2.27, z0: 0.06, z1: 1.44 },      // desk
  { x0: -2.02, x1: -0.48, z0: -2.0, z1: -1.42 },   // wardrobe
  { x0: 0.62, x1: 1.5, z0: 0.2, z1: 0.95 },        // chair zone
];
const RAD = 0.26;
function resolve(p) {
  p.x = Math.max(-HALF_W + RAD, Math.min(HALF_W - RAD, p.x));
  p.z = Math.max(-HALF_D + RAD, Math.min(HALF_D - RAD, p.z));
  for (const b of solids) {
    const x0 = b.x0 - RAD, x1 = b.x1 + RAD, z0 = b.z0 - RAD, z1 = b.z1 + RAD;
    if (p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1) {
      const dl = p.x - x0, dr = x1 - p.x, db = p.z - z0, df = z1 - p.z;
      const m = Math.min(dl, dr, db, df);
      if (m === dl) p.x = x0; else if (m === dr) p.x = x1;
      else if (m === db) p.z = z0; else p.z = z1;
    }
  }
}

/* ---------- loop ---------- */
const clock = new THREE.Clock();
let stepAccum = 0, breathAccum = 3;

function update(dt, dtT) {
  // movement
  let mx = joy.dx, mz = -joy.dy;
  if (keys['w'] || keys['arrowup']) mz += 1;
  if (keys['s'] || keys['arrowdown']) mz -= 1;
  if (keys['a'] || keys['arrowleft']) mx -= 1;
  if (keys['d'] || keys['arrowright']) mx += 1;
  const mag = Math.hypot(mx, mz);
  let moving = false;
  if (mag > 0.08) {
    const s = Math.min(1, mag);
    const nx = mx / mag * s, nz = mz / mag * s;
    const fwd = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
    const rgt = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
    const v = fwd.multiplyScalar(nz).add(rgt.multiplyScalar(nx));
    player.pos.x += v.x * player.speed * dt;
    player.pos.z += v.z * player.speed * dt;
    resolve(player.pos);
    moving = true;
    player.bob += dt * 9;
    stepAccum += dt;
    if (stepAccum > 0.52) { stepAccum = 0; audio.step(); }
  }
  const sway = state.step / 10;
  camera.position.set(
    player.pos.x + Math.sin(player.bob * 0.5) * 0.006 * sway,
    1.62 + Math.sin(player.bob) * 0.013 + Math.sin(performance.now() * 0.0007) * 0.004 * sway,
    player.pos.z
  );
  camera.rotation.set(player.pitch, player.yaw, Math.sin(performance.now() * 0.0005) * 0.004 * sway);

  // flashlight rides in the hand, slightly off-centre
  const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  bounce.position.copy(camera.position).add(new THREE.Vector3(0, -0.35, 0));
  flash.position.copy(camera.position).add(new THREE.Vector3(0.1, -0.12, 0).applyQuaternion(camera.quaternion));
  flashTarget.position.copy(camera.position).add(dir.multiplyScalar(6));
  const flicker = state.step > 5 ? (Math.random() < 0.012 * (state.step - 4) ? 0.35 : 1) : 1;
  flash.intensity = 42 * flicker;

  // object animation
  for (const o of objects) {
    const goal = o.state;
    o.t += (goal - o.t) * Math.min(1, dt * 5.5);
    if (Math.abs(o.t - goal) < 0.001) o.t = goal;
    o.apply(o.t);
  }

  if (state.running && !state.ending) {
    state.visTimer -= dtT;
    if (state.visTimer <= 0) {
      state.visTimer = 0.2;
      for (const o of objects) o.seen = isSeen(o);
    }
    state.changeTimer -= dtT;
    if (state.changeTimer <= 0) {
      const wrong = objects.filter(o => o.state === 1).length;
      if (wrong < 3) {
        const now = performance.now() / 1000;
        const cands = objects.filter(o => o.state === 0 && !o.seen && (now - o.lastChange) > 6);
        if (cands.length) {
          breakObject(cands[Math.floor(Math.random() * cands.length)]);
          state.changeTimer = changeInterval();
        } else state.changeTimer = 1.5;
      } else state.changeTimer = 2.5;
    }
    for (const o of objects) {
      if (o.state === 1) {
        o.timer += dtT;
        if (!o.counted && o.timer > missAfter()) {
          o.counted = true;
          state.missed += 1;
          state.step = Math.min(10, state.step + 1);
          state.stepPulse = 1;
          audio.miss();
          hud(); save();
        }
      }
    }
    if (state.step >= 10) endNight();
  }

  // presence pressure on the picture
  const p = state.step / 10;
  scene.fog.density = 0.062 + Math.min(0.055, state.night * 0.004) + p * 0.055 + (state.stepPulse * 0.02);
  state.stepPulse = Math.max(0, state.stepPulse - dt * 0.6);
  el.vignette.style.boxShadow = `inset 0 0 ${60 + p * 160}px rgba(${20 + p * 60},0,0,${0.35 + p * 0.4})`;

  // breath / heartbeat rises with the presence
  if (state.running && audio.ctx && !audio.muted) {
    state.beatTimer -= dtT;
    if (state.beatTimer <= 0) {
      const strength = p;
      const interval = 1.9 - strength * 1.15;
      state.beatTimer = interval;
      if (strength > 0.12) {
        audio.thump(44 + strength * 10, 0.06 + strength * 0.20, 0.3);
        setTimeout(() => audio.thump(40 + strength * 8, 0.04 + strength * 0.12, 0.26), 190);
      }
      breathAccum -= 1;
      if (breathAccum <= 0 && strength > 0.25) { breathAccum = 2 + Math.random() * 2; audio.breath(strength); }
    }
  }

  updateTarget();
}

function frame() {
  requestAnimationFrame(frame);
  const raw = clock.getDelta();
  const dt = Math.min(0.05, raw);
  const dtT = Math.min(0.5, raw);
  update(dt, dtT);
  renderer.render(scene, camera);
}

const HFOV = 92;                     // keep the horizontal view steady; vertical follows the screen
function fitCamera() {
  const w = window.innerWidth, h = window.innerHeight;
  camera.aspect = w / h;
  const vFov = 2 * Math.atan(Math.tan(HFOV * Math.PI / 360) / camera.aspect) * 180 / Math.PI;
  camera.fov = Math.max(42, Math.min(84, vFov));
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  document.body.classList.toggle('portrait', h > w * 1.02);
}
window.addEventListener('resize', fitCamera);
window.addEventListener('orientationchange', () => setTimeout(fitCamera, 260));

/* ---------- start ---------- */
document.getElementById('startBtn').addEventListener('click', () => {
  el.intro.classList.add('hide');
  el.hud.classList.remove('hidden');
  audio.init(); audio.resume();
  applyNightLook();
  applyOffline();
  startNight();
  if (offlineNote) toast(offlineNote, 4200);
});
setInterval(() => { if (state.running) save(); }, 10000);
window.addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

function toast(text, ms) {
  el.toast.textContent = text;
  el.toast.classList.add('on');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.toast.classList.remove('on'), ms || 3000);
}

el.mute.addEventListener('click', () => {
  audio.muted = !audio.muted;
  if (audio.master) audio.master.gain.value = audio.muted ? 0 : 0.9;
  el.mute.textContent = audio.muted ? '✕' : '♪';
});

applyNightLook();
fitCamera();
frame();

/* ---------- debug hooks (harmless; used for visual checks) ---------- */
window.__dbg = {
  state, objects, player, camera,
  breakObject, restoreObject, startNight, getTarget: () => targetObj, updateTarget,
  lookAt(name) {
    const o = objects.find(x => x.id === name);
    if (!o) return;
    const p = worldCenter(o);
    const dx = p.x - player.pos.x, dz = p.z - player.pos.z;
    player.yaw = Math.atan2(-dx, -dz);
    player.pitch = Math.atan2(p.y - 1.62, Math.hypot(dx, dz));
  },
  go(x, z, yaw, pitch) { player.pos.x = x; player.pos.z = z; if (yaw !== undefined) player.yaw = yaw; if (pitch !== undefined) player.pitch = pitch; },
  skipIntro() { el.intro.classList.add('hide'); el.hud.classList.remove('hidden'); startNight(); },
};
