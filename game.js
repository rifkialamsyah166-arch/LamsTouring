import * as THREE from 'https://unpkg.com';
import { GLTFLoader } from 'https://unpkg.com';
import { Sky } from 'https://unpkg.com';

const BIKES = [
  { id: 'xmax', name: 'Yamaha XMAX', file: './models/xmax.glb', topSpeed: 135, accel: 36 },
  { id: 'astrea', name: 'Honda Astrea Grand', file: './models/astrea_grand.glb', topSpeed: 95, accel: 25 },
  { id: 'ultra', name: 'Harley Ultra 2017', file: './models/harley_ultra_2017.glb', topSpeed: 165, accel: 42 },
  { id: 'roadglide', name: 'Harley Road Glide Ultra', file: './models/harley_road_glide.glb', topSpeed: 175, accel: 45 },
  { id: 'gs1200', name: 'BMW GS1200', file: './models/bmw_gs1200.glb', topSpeed: 185, accel: 48 }
];

let selectedBike = BIKES[2];
let isPlaying = false;
let isFPP = false;
let speed = 0;
let steerAngle = 0;
let seinLeft = false, seinRight = false;
let masterVolume = 0.6;
const input = { gas: false, brake: false, rev: false, left: false, right: false };

const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 1500);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
container.appendChild(renderer.domElement);

const sky = new Sky();
sky.scale.setScalar(45000);
scene.add(sky);

const sun = new THREE.Vector3();
const hemiLight = new THREE.HemisphereLight(0xffeebb, 0x1e293b, 0.85);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xffdfba, 2.8);
dirLight.castShadow = true;
dirLight.shadow.mapSize.width = 2048;
dirLight.shadow.mapSize.height = 2048;
dirLight.shadow.camera.near = 1;
dirLight.shadow.camera.far = 250;
const d = 65;
dirLight.shadow.camera.left = -d;
dirLight.shadow.camera.right = d;
dirLight.shadow.camera.top = d;
dirLight.shadow.camera.bottom = -d;
dirLight.shadow.bias = -0.0005;
scene.add(dirLight);
scene.add(dirLight.target);

const pmremGenerator = new THREE.PMREMGenerator(renderer);
let envRT;

function setLightingPreset(mode) {
  const uniforms = sky.material.uniforms;
  let elevation = 12;
  let azimuth = 140;

  if (mode === 'golden') {
    elevation = 9;
    uniforms['turbidity'].value = 10;
    uniforms['rayleigh'].value = 3;
    uniforms['mieCoefficient'].value = 0.005;
    uniforms['mieDirectionalG'].value = 0.82;
    dirLight.color.setHex(0xffb76b);
    dirLight.intensity = 3.0;
    hemiLight.color.setHex(0xffd2a1);
    hemiLight.groundColor.setHex(0x1e293b);
    hemiLight.intensity = 0.9;
    scene.fog = new THREE.FogExp2(0xd99b66, 0.0014);
  } else if (mode === 'day') {
    elevation = 48;
    uniforms['turbidity'].value = 4;
    uniforms['rayleigh'].value = 1.5;
    uniforms['mieCoefficient'].value = 0.003;
    uniforms['mieDirectionalG'].value = 0.75;
    dirLight.color.setHex(0xffffff);
    dirLight.intensity = 2.6;
    hemiLight.color.setHex(0xdbeafe);
    hemiLight.groundColor.setHex(0x334155);
    hemiLight.intensity = 1.1;
    scene.fog = new THREE.FogExp2(0x93c5fd, 0.0011);
  } else {
    elevation = -4;
    uniforms['turbidity'].value = 2;
    uniforms['rayleigh'].value = 0.4;
    dirLight.color.setHex(0x64748b);
    dirLight.intensity = 0.45;
    hemiLight.color.setHex(0x1e293b);
    hemiLight.groundColor.setHex(0x090d16);
    hemiLight.intensity = 0.4;
    scene.fog = new THREE.FogExp2(0x090d16, 0.0022);
  }

  const phi = THREE.MathUtils.degToRad(90 - elevation);
  const theta = THREE.MathUtils.degToRad(azimuth);
  sun.setFromSphericalCoords(1, phi, theta);
  uniforms['sunPosition'].value.copy(sun);

  if (envRT) envRT.dispose();
  envRT = pmremGenerator.fromScene(sky);
  scene.environment = envRT.texture;
}
setLightingPreset('golden');

document.getElementById('time-select').addEventListener('change', (e) => {
  setLightingPreset(e.target.value);
});
function createAsphaltTextures() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#262930';
  ctx.fillRect(0, 0, 512, 512);

  const imgData = ctx.getImageData(0, 0, 512, 512);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    const grain = (Math.random() - 0.5) * 34;
    data[i] = Math.max(15, Math.min(90, data[i] + grain));
    data[i + 1] = Math.max(15, Math.min(90, data[i + 1] + grain));
    data[i + 2] = Math.max(18, Math.min(98, data[i + 2] + grain));
  }
  ctx.putImageData(imgData, 0, 0);

  ctx.fillStyle = 'rgba(12, 14, 18, 0.25)';
  ctx.fillRect(110, 0, 75, 512);
  ctx.fillRect(327, 0, 75, 512);

  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(22, 0, 12, 512);
  ctx.fillRect(478, 0, 12, 512);

  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(250, 40, 12, 180);
  ctx.fillRect(250, 296, 12, 180);

  const colorTex = new THREE.CanvasTexture(canvas);
  colorTex.wrapS = THREE.RepeatWrapping;
  colorTex.wrapT = THREE.RepeatWrapping;
  colorTex.anisotropy = 8;
  colorTex.colorSpace = THREE.SRGBColorSpace;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 256;
  roughCanvas.height = 256;
  const rCtx = roughCanvas.getContext('2d');
  rCtx.fillStyle = '#c8c8c8';
  rCtx.fillRect(0, 0, 256, 256);
  const rData = rCtx.getImageData(0, 0, 256, 256);
  for (let i = 0; i < rData.data.length; i += 4) {
    const v = 160 + (Math.random() - 0.5) * 60;
    rData.data[i] = rData.data[i + 1] = rData.data[i + 2] = v;
  }
  rCtx.putImageData(rData, 0, 0);
  const roughTex = new THREE.CanvasTexture(roughCanvas);
  roughTex.wrapS = THREE.RepeatWrapping;
  roughTex.wrapT = THREE.RepeatWrapping;

  return { colorTex, roughTex };
}

const { colorTex: roadColorTex, roughTex: roadRoughTex } = createAsphaltTextures();

function createGroundTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1e3f20';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4000; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? '#264e27' : '#163018';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(300, 300);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const rawPoints = [
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(0, 0, 250),
  new THREE.Vector3(20, 0, 500),
  new THREE.Vector3(-15, 0, 750),
  new THREE.Vector3(65, 2, 1000),
  new THREE.Vector3(160, 5, 1250),
  new THREE.Vector3(110, 8, 1500),
  new THREE.Vector3(220, 12, 1750),
  new THREE.Vector3(340, 24, 1950),
  new THREE.Vector3(260, 38, 2150),
  new THREE.Vector3(410, 48, 2320),
  new THREE.Vector3(480, 42, 2050),
  new THREE.Vector3(390, 28, 1750),
  new THREE.Vector3(460, 18, 1400),
  new THREE.Vector3(350, 10, 1050),
  new THREE.Vector3(240, 4, 700),
  new THREE.Vector3(140, 1, 350),
  new THREE.Vector3(50, 0, -180)
];
const roadCurve = new THREE.CatmullRomCurve3(rawPoints, true, 'catmullrom', 0.45);
const totalRoadLength = roadCurve.getLength();

const divisions = 2400;
const roadWidth = 6.2;
const roadGeo = new THREE.BufferGeometry();
const vertices = [], uvs = [];
const indices = [];

for (let i = 0; i <= divisions; i++) {
  const t = i / divisions;
  const pt = roadCurve.getPointAt(t);
  const tangent = roadCurve.getTangentAt(t);
  const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();

  const left = pt.clone().addScaledVector(normal, -roadWidth);
  const right = pt.clone().addScaledVector(normal, roadWidth);
  vertices.push(left.x, left.y + 0.08, left.z, right.x, right.y + 0.08, right.z);

  const vCoord = (t * totalRoadLength) / 14;
  uvs.push(0, vCoord, 1, vCoord);
}

for (let i = 0; i < divisions; i++) {
  const a = i * 2, b = i * 2 + 1, c = i * 2 + 2, d = i * 2 + 3;
  indices.push(a, b, c, b, d, c);
}
roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
roadGeo.setIndex(indices);
roadGeo.computeVertexNormals();

const roadMat = new THREE.MeshStandardMaterial({
  map: roadColorTex,
  roughnessMap: roadRoughTex,
  roughness: 0.78,
  metalness: 0.08
});
const roadMesh = new THREE.Mesh(roadGeo, roadMat);
roadMesh.receiveShadow = true;
scene.add(roadMesh);

const railPostGeo = new THREE.BoxGeometry(0.18, 0.85, 0.18);
const railBeamGeo = new THREE.BoxGeometry(0.12, 0.28, 4.4);
const railMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.75, roughness: 0.3 });

const railCount = 700;
const postInst = new THREE.InstancedMesh(railPostGeo, railMat, railCount * 2);
const beamInst = new THREE.InstancedMesh(railBeamGeo, railMat, railCount * 2);
const dummy = new THREE.Object3D();
let instIdx = 0;

for (let i = 0; i < railCount; i++) {
  const t = i / railCount;
  if (t < 0.22 || t > 0.88) continue;

  const pt = roadCurve.getPointAt(t);
  const tangent = roadCurve.getTangentAt(t);
  const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
  const yaw = Math.atan2(tangent.x, tangent.z);

  [-1, 1].forEach((side) => {
    const pos = pt.clone().addScaledVector(normal, side * (roadWidth + 0.45));
    dummy.position.set(pos.x, pos.y + 0.42, pos.z);
    dummy.rotation.set(0, yaw, 0);
    dummy.updateMatrix();
    postInst.setMatrixAt(instIdx, dummy.matrix);

    dummy.position.set(pos.x, pos.y + 0.68, pos.z);
    dummy.updateMatrix();
    beamInst.setMatrixAt(instIdx, dummy.matrix);
    instIdx++;
  });
}
postInst.count = instIdx;
beamInst.count = instIdx;
postInst.castShadow = true;
beamInst.castShadow = true;
scene.add(postInst, beamInst);
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(5000, 5000),
  new THREE.MeshStandardMaterial({ map: createGroundTexture(), roughness: 0.95 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.05;
ground.receiveShadow = true;
scene.add(ground);

const bldgColors = [0x475569, 0x64748b, 0x334155, 0x94a3b8];
const trunkMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 });
const leafMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.8 });
const rockMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.92 });

for (let i = 0; i < 360; i++) {
  const t = i / 360;
  const pt = roadCurve.getPointAt(t);
  const tangent = roadCurve.getTangentAt(t);
  const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
  const side = i % 2 === 0 ? 1 : -1;
  const dist = roadWidth + 7 + (i % 4) * 5;
  const pos = pt.clone().addScaledVector(normal, side * dist);

  if (t <= 0.22 || t > 0.88) {
    const h = 14 + (i % 6) * 7;
    const bldg = new THREE.Mesh(
      new THREE.BoxGeometry(10, h, 10),
      new THREE.MeshStandardMaterial({
        color: bldgColors[i % bldgColors.length],
        metalness: 0.35,
        roughness: 0.35
      })
    );
    bldg.position.set(pos.x, pos.y + h / 2 - 0.5, pos.z);
    bldg.castShadow = true;
    bldg.receiveShadow = true;
    scene.add(bldg);
  } else if (t <= 0.45) {
    const treeGroup = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.55, 3, 6), trunkMat);
    trunk.position.y = 1.5;
    const cone1 = new THREE.Mesh(new THREE.ConeGeometry(3.2, 7, 7), leafMat);
    cone1.position.y = 5.5;
    const cone2 = new THREE.Mesh(new THREE.ConeGeometry(2.4, 5.5, 7), leafMat);
    cone2.position.y = 8.5;
    trunk.castShadow = cone1.castShadow = cone2.castShadow = true;
    treeGroup.add(trunk, cone1, cone2);
    treeGroup.position.set(pos.x, pos.y - 0.5, pos.z);
    scene.add(treeGroup);
  } else {
    const scale = 6 + (i % 5) * 3;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(scale, 1), rockMat);
    rock.position.set(pos.x + side * 6, pos.y + scale * 0.4 - 1, pos.z);
    rock.rotation.set(i, i * 0.5, 0);
    rock.castShadow = true;
    rock.receiveShadow = true;
    scene.add(rock);
  }
}

const bikeContainer = new THREE.Group();
scene.add(bikeContainer);
const loader = new GLTFLoader();

const headLight = new THREE.SpotLight(0xfffbeb, 6, 65, Math.PI / 5, 0.4, 1);
headLight.position.set(0, 1.05, 0.9);
headLight.target.position.set(0, 0.3, 18);
bikeContainer.add(headLight);
bikeContainer.add(headLight.target);

const blinkMatL = new THREE.MeshBasicMaterial({ color: 0x332200 });
const blinkMatR = new THREE.MeshBasicMaterial({ color: 0x332200 });
const blinkMeshL = new THREE.Mesh(new THREE.SphereGeometry(0.07), blinkMatL);
const blinkMeshR = new THREE.Mesh(new THREE.SphereGeometry(0.07), blinkMatR);
blinkMeshL.position.set(-0.35, 0.9, 1.0);
blinkMeshR.position.set(0.35, 0.9, 1.0);
bikeContainer.add(blinkMeshL, blinkMeshR);

function loadBikeModel(bike) {
  while (bikeContainer.children.length > 4) {
    bikeContainer.remove(bikeContainer.children[4]);
  }
  loader.load(
    bike.file,
    (gltf) => {
      const model = gltf.scene;
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z);
      if (maxDim > 0) {
        const scaleFactor = 2.2 / maxDim;
        model.scale.setScalar(scaleFactor);
      }
      const scaledBox = new THREE.Box3().setFromObject(model);
      model.position.y = -scaledBox.min.y;

      model.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });
      bikeContainer.add(model);
    },
    undefined,
    () => {
      const fallback = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.95, 2.0),
        new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.75, roughness: 0.2 })
      );
      fallback.position.y = 0.55;
      fallback.castShadow = true;
      bikeContainer.add(fallback);
    }
  );
}
loadBikeModel(selectedBike);

let audioCtx, osc1, osc2, gainNode;
function initHarleyAudio() {
  if (audioCtx) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  osc1 = audioCtx.createOscillator();
  osc2 = audioCtx.createOscillator();
  gainNode = audioCtx.createGain();
  osc1.type = 'sawtooth';
  osc2.type = 'triangle';
  osc1.frequency.value = 38;
  osc2.frequency.value = 57;
  gainNode.gain.value = masterVolume * 0.4;
  osc1.connect(gainNode);
  osc2.connect(gainNode);
  gainNode.connect(audioCtx.destination);
  osc1.start();
  osc2.start();
}

document.getElementById('vol-slider').addEventListener('input', (e) => {
  masterVolume = parseFloat(e.target.value);
  if (gainNode && audioCtx) {
    gainNode.gain.setTargetAtTime(masterVolume * 0.4, audioCtx.currentTime, 0.05);
  }
});

const bikeSelector = document.getElementById('bike-selector');
BIKES.forEach((b) => {
  const btn = document.createElement('button');
  btn.textContent = b.name;
  btn.className = 'secondary';
  btn.onclick = () => {
    selectedBike = b;
    loadBikeModel(b);
    alert('Motor dipilih: ' + b.name);
  };
  bikeSelector.appendChild(btn);
});

document.getElementById('btn-play').onclick = () => {
  initHarleyAudio();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  document.getElementById('main-menu').classList.add('hidden');
  document.getElementById('hud').classList.remove('hidden');
  isPlaying = true;
};
document.getElementById('btn-garage').onclick = () => {
  document.getElementById('main-menu').classList.add('hidden');
  document.getElementById('garage-menu').classList.remove('hidden');
};
document.getElementById('btn-back-garage').onclick = () => {
  document.getElementById('garage-menu').classList.add('hidden');
  document.getElementById('main-menu').classList.remove('hidden');
};
document.getElementById('btn-settings').onclick = () => {
  document.getElementById('main-menu').classList.add('hidden');
  document.getElementById('settings-menu').classList.remove('hidden');
};
document.getElementById('btn-back-settings').onclick = () => {
  document.getElementById('settings-menu').classList.add('hidden');
  document.getElementById('main-menu').classList.remove('hidden');
};
document.getElementById('btn-exit').onclick = () => {
  isPlaying = false;
  document.getElementById('hud').classList.add('hidden');
  document.getElementById('main-menu').classList.remove('hidden');
};
document.getElementById('btn-cam').onclick = () => { isFPP = !isFPP; };
document.getElementById('btn-sein-l').onclick = () => { seinLeft = !seinLeft; seinRight = false; };
document.getElementById('btn-sein-r').onclick = () => { seinRight = !seinRight; seinLeft = false; };

function bindHold(id, key) {
  const el = document.getElementById(id);
  el.addEventListener('pointerdown', () => input[key] = true);
  el.addEventListener('pointerup', () => input[key] = false);
  el.addEventListener('pointerleave', () => input[key] = false);
}
bindHold('btn-gas', 'gas');
bindHold('btn-brake', 'brake');
bindHold('btn-rev', 'rev');
bindHold('btn-left', 'left');
bindHold('btn-right', 'right');

const sampleCount = 1000;
const sampledRoad = [];
for (let i = 0; i < sampleCount; i++) {
  const t = i / sampleCount;
  sampledRoad.push({ t, pt: roadCurve.getPointAt(t) });
}

function getClosestRoadInfo(pos) {
  let bestDistSq = Infinity;
  let bestSample = sampledRoad[0];
  for (let i = 0; i < sampleCount; i++) {
    const dx = pos.x - sampledRoad[i].pt.x;
    const dz = pos.z - sampledRoad[i].pt.z;
    const dSq = dx * dx + dz * dz;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestSample = sampledRoad[i];
    }
  }
  return { dist: Math.sqrt(bestDistSq), pt: bestSample.pt, t: bestSample.t };
}

const clock = new THREE.Clock();
const zoneLabel = document.getElementById('zone-label');

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  if (isPlaying) {
    if (input.gas) speed = Math.min(speed + selectedBike.accel * dt, selectedBike.topSpeed / 3.6);
    else if (input.brake) speed = Math.max(speed - 65 * dt, 0);
    else if (input.rev) speed = Math.max(speed - 16 * dt, -6);
    else speed = THREE.MathUtils.lerp(speed, 0, dt * 0.8);

    const targetSteer = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    steerAngle = THREE.MathUtils.lerp(steerAngle, targetSteer * 1.45, dt * 4.5);
    bikeContainer.rotation.y += steerAngle * dt * (speed >= 0 ? 1 : -1) * 0.65;
    bikeContainer.rotation.z = THREE.MathUtils.lerp(
      bikeContainer.rotation.z,
      -targetSteer * 0.3 * Math.min(Math.abs(speed) / 15, 1),
      dt * 6
    );

    bikeContainer.position.x += Math.sin(bikeContainer.rotation.y) * speed * dt;
    bikeContainer.position.z += Math.cos(bikeContainer.rotation.y) * speed * dt;

    const roadInfo = getClosestRoadInfo(bikeContainer.position);
    bikeContainer.position.y = THREE.MathUtils.lerp(bikeContainer.position.y, roadInfo.pt.y + 0.08, dt * 12);

    if (roadInfo.t >= 0.22 && roadInfo.t <= 0.88 && roadInfo.dist > roadWidth - 0.3) {
      const pushDir = new THREE.Vector3(
        roadInfo.pt.x - bikeContainer.position.x,
        0,
        roadInfo.pt.z - bikeContainer.position.z
      ).normalize();
      bikeContainer.position.x += pushDir.x * (roadInfo.dist - (roadWidth - 0.3));
      bikeContainer.position.z += pushDir.z * (roadInfo.dist - (roadWidth - 0.3));
      speed *= 0.92;
    }

    if (roadInfo.t <= 0.22 || roadInfo.t > 0.88) zoneLabel.textContent = 'ZONA: PERKOTAAN';
    else if (roadInfo.t <= 0.45) zoneLabel.textContent = 'ZONA: HUTAN';
    else zoneLabel.textContent = 'ZONA: PEGUNUNGAN BERLIKU';

    document.getElementById('speedometer').textContent = Math.round(Math.abs(speed) * 3.6) + ' KM/H';

if (osc1 && osc2) {
const freq = 36 + Math.abs(speed) * 2.1;
osc1.frequency.setTargetAtTime(freq, audioCtx.currentTime, 0.05);
osc2.frequency.setTargetAtTime(freq * 1.5, audioCtx.currentTime, 0.05);
}
if (isFPP) {
const fppOffset = new THREE.Vector3(0, 1.32, 0.32).applyAxisAngle(new THREE.Vector3(0, 1, 0), bikeContainer.rotation.y);
camera.position.copy(bikeContainer.position).add(fppOffset);
const lookTarget = new THREE.Vector3(0, 1.22, 16).applyAxisAngle(new THREE.Vector3(0, 1, 0), bikeContainer.rotation.y);
camera.lookAt(bikeContainer.position.clone().add(lookTarget));
} else {
const tppOffset = new THREE.Vector3(0, 2.35, -5.0).applyAxisAngle(new THREE.Vector3(0, 1, 0), bikeContainer.rotation.y);
camera.position.lerp(bikeContainer.position.clone().add(tppOffset), dt * 8);
camera.lookAt(bikeContainer.position.clone().add(new THREE.Vector3(0, 1.05, 0)));
}
} else {
const t = clock.getElapsedTime() * 0.6;
camera.position.set(
bikeContainer.position.x + Math.sin(t) * 4.0,
bikeContainer.position.y + 1.75,
bikeContainer.position.z + Math.cos(t) * 4.0
);
camera.lookAt(bikeContainer.position.clone().add(new THREE.Vector3(0, 0.85, 0)));
}
dirLight.position.copy(bikeContainer.position).addScaledVector(sun, 80);
dirLight.target.position.copy(bikeContainer.position);
dirLight.target.updateMatrixWorld();
const blinkOn = Math.floor(clock.getElapsedTime() * 3) % 2 === 0;
blinkMatL.color.setHex(seinLeft && blinkOn ? 0xffaa00 : 0x332200);
blinkMatR.color.setHex(seinRight && blinkOn ? 0xffaa00 : 0x332200);
renderer.render(scene, camera);
}
animate();
window.addEventListener('resize', () => {
camera.aspect = window.innerWidth / window.innerHeight;
camera.updateProjectionMatrix();
renderer.setSize(window.innerWidth, window.innerHeight);
});
