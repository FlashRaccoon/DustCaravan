// ======================
// SCÈNE THREE.JS
// ======================

const canvas = document.getElementById('three-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.shadowMap.enabled = true;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1a1a2e);

const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000);
camera.position.set(0, 8, 16);
camera.lookAt(0, 0, 0);

// --- LUMIÈRES ---
const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 1);
dirLight.position.set(10, 20, 10);
dirLight.castShadow = true;
scene.add(dirLight);

// --- GRILLE ---
const gridHelper = new THREE.GridHelper(40, 40, 0x444466, 0x333355);
scene.add(gridHelper);

// --- GROUPE WAGON ---
const wagonGroup = new THREE.Group();
scene.add(wagonGroup);

// --- CHÂSSIS DE BASE ---
const chassisGeo = new THREE.BoxGeometry(6, 0.3, 2);
const chassisMat = new THREE.MeshPhongMaterial({ color: 0x555577 });
const chassis = new THREE.Mesh(chassisGeo, chassisMat);
chassis.position.y = 0.15;
chassis.receiveShadow = true;
wagonGroup.add(chassis);

// --- ROUES ---
const wheelPositions = [-2, 0, 2];
const wheelGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.2, 16);
const wheelMat = new THREE.MeshPhongMaterial({ color: 0x222233 });

wheelPositions.forEach(xPos => {
  [-1.1, 1.1].forEach(zPos => {
    const wheel = new THREE.Mesh(wheelGeo, wheelMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(xPos, -0.1, zPos);
    wagonGroup.add(wheel);
  });
});

// --- CAMÉRA ORBIT (simple) ---
let isOrbiting = false;
let lastMouse = { x: 0, y: 0 };
let spherical = { theta: 0, phi: Math.PI / 4, radius: 18 };

canvas.addEventListener('mousedown', e => {
  if (e.button === 0) { isOrbiting = true; lastMouse = { x: e.clientX, y: e.clientY }; }
});
window.addEventListener('mouseup', () => { isOrbiting = false; });
window.addEventListener('mousemove', e => {
  if (!isOrbiting) return;
  const dx = e.clientX - lastMouse.x;
  const dy = e.clientY - lastMouse.y;
  spherical.theta -= dx * 0.005;
  spherical.phi = Math.max(0.1, Math.min(Math.PI / 2, spherical.phi - dy * 0.005));
  lastMouse = { x: e.clientX, y: e.clientY };
});
canvas.addEventListener('wheel', e => {
  spherical.radius = Math.max(5, Math.min(50, spherical.radius + e.deltaY * 0.05));
});

function updateCamera() {
  camera.position.x = spherical.radius * Math.sin(spherical.phi) * Math.sin(spherical.theta);
  camera.position.y = spherical.radius * Math.cos(spherical.phi);
  camera.position.z = spherical.radius * Math.sin(spherical.phi) * Math.cos(spherical.theta);
  camera.lookAt(0, 1, 0);
}

// --- RESIZE ---
function resizeRenderer() {
  const main = document.getElementById('viewport');
  const w = main.clientWidth;
  const h = main.clientHeight;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resizeRenderer);
resizeRenderer();

// --- BOUCLE ---
function animate() {
  requestAnimationFrame(animate);
  updateCamera();
  renderer.render(scene, camera);
}
animate();

// --- GRILLE DE PLACEMENT ---
// placedModules[x][y] = { moduleId, mesh }
const GRID_COLS = 6;
const GRID_ROWS = 4;
const CELL_SIZE = 1;
const placedModules = {};

function cellKey(x, y) { return `${x}_${y}`; }

function isCellFree(x, y, sx, sy) {
  for (let dx = 0; dx < sx; dx++)
    for (let dy = 0; dy < sy; dy++)
      if (placedModules[cellKey(x + dx, y + dy)]) return false;
  return true;
}

function placeModule(moduleDef, gridX, gridY) {
  const { size, color, id } = moduleDef;
  if (!isCellFree(gridX, gridY, size.x, size.y)) return false;

  const geo = new THREE.BoxGeometry(size.x * CELL_SIZE, size.y * CELL_SIZE, size.z * CELL_SIZE);
  const mat = new THREE.MeshPhongMaterial({ color });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;

  mesh.position.set(
    (gridX + size.x / 2 - GRID_COLS / 2) * CELL_SIZE,
    0.3 + (size.y / 2) * CELL_SIZE,
    0
  );
  mesh.userData = { moduleId: id, gridX, gridY, size, moduleDef };
  wagonGroup.add(mesh);

  for (let dx = 0; dx < size.x; dx++)
    for (let dy = 0; dy < size.y; dy++)
      placedModules[cellKey(gridX + dx, gridY + dy)] = mesh;

  updateStats();
  return true;
}

function removeModule(mesh) {
  const { gridX, gridY, size } = mesh.userData;
  for (let dx = 0; dx < size.x; dx++)
    for (let dy = 0; dy < size.y; dy++)
      delete placedModules[cellKey(gridX + dx, gridY + dy)];
  wagonGroup.remove(mesh);
  updateStats();
}
