import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MODULE_DEFS } from './modules.js';
import gsap from 'https://cdn.jsdelivr.net/npm/gsap@3.12.2/+esm';

// Mets ça temporairement en haut de main.js
console.log('✅ Script chargé');


// ═══════════════════════════════════════════
// BUILD BASE WAGON
// ═══════════════════════════════════════════
function buildBaseWagon() {
  // Ne pas vider occupiedCells, c'est une const
  placedModules = [];
  gridMinX = 0;
  gridMaxX = 1;
  gridMaxY = 0;

  const baseDefs = [
    MODULE_DEFS.find(d => d.id === 'motor_basic'),
    MODULE_DEFS.find(d => d.id === 'cargo_basic'),
  ].filter(Boolean);

  markCells(0, 0, 1, 1, true);
  markCells(1, 0, 1, 1, true);

  baseDefs.forEach((def, i) => {
    const mesh = makeCubeMesh(def, i, 0);
    const pos = gridToWorld(i, 0);
    mesh.position.copy(pos);
    mesh.userData.isBase = true;
    wagonGroup.add(mesh);
    placedModules.push({ 
      defId: def.id, 
      gridX: i, 
      gridY: 0, 
      gridW: 1, 
      gridH: 1, 
      mesh, 
      isBase: true 
    });
  });
}


// ═══════════════════════════════════════════
// STATS DE BASE
// ═══════════════════════════════════════════
const BASE_STATS = { 
  hp: 100, 
  fuel: 5, 
  cargo: 10, 
  speed: 60, 
  stability: 100, 
  crew: 0, 
  moral: 0 
};
let currentStats = { ...BASE_STATS };

// ═══════════════════════════════════════════
// COMPOSITION STATE
// ═══════════════════════════════════════════
const composition = {
  crew: [
    { name: 'Sal', role: 'Pilote' },
    { name: 'Iris', role: 'Mécano' }
  ],
  stock: [
    { name: 'Eau', qty: 50 }
  ]
};

// ═══════════════════════════════════════════
// GRID STATE
// ═══════════════════════════════════════════
const occupiedCells = {};
let placedModules = [];
let gridMinX = 0, gridMaxX = 1, gridMaxY = 0;
let wheelMeshes = [];

function cellKey(x, y) { 
  return `${x},${y}`; 
}

function markCells(x, y, w, h, val) {
  for (let dx = 0; dx < w; dx++)
    for (let dy = 0; dy < h; dy++)
      occupiedCells[cellKey(x+dx, y+dy)] = val || undefined;
}

function updateGridBounds() {
  gridMinX = Infinity; 
  gridMaxX = -Infinity; 
  gridMaxY = 0;
  for (const pm of placedModules) {
    gridMinX = Math.min(gridMinX, pm.gridX);
    gridMaxX = Math.max(gridMaxX, pm.gridX + pm.gridW - 1);
    gridMaxY = Math.max(gridMaxY, pm.gridY + pm.gridH - 1);
  }
  if (placedModules.length === 0) { 
    gridMinX = 0; 
    gridMaxX = 1; 
  }
}

function canPlace(x, y, w, h) {
  for (let dx = 0; dx < w; dx++)
    for (let dy = 0; dy < h; dy++)
      if (occupiedCells[cellKey(x+dx, y+dy)]) return false;

  const neighbors = [[-1,0],[1,0],[0,-1],[0,1]];
  for (let dx = 0; dx < w; dx++) {
    for (let dy = 0; dy < h; dy++) {
      for (const [nx, ny] of neighbors) {
        const ax = x+dx+nx, ay = y+dy+ny;
        if (ay < 0) continue;
        if (occupiedCells[cellKey(ax, ay)]) return true;
      }
    }
  }
  if (y === 0) {
    for (let dx = 0; dx < w; dx++) {
      const ax = x+dx;
      if (occupiedCells[cellKey(ax-1, 0)] || occupiedCells[cellKey(ax+1, 0)]) return true;
    }
  }
  return false;
}

// ═══════════════════════════════════════════
// STATS SYSTEM
// ═══════════════════════════════════════════
function recomputeStats() {
  currentStats = { ...BASE_STATS };
  for (const pm of placedModules) {
    const def = MODULE_DEFS.find(d => d.id === pm.defId);
    if (!def) continue;
    for (const [k, v] of Object.entries(def.stats || {})) {
      if (currentStats[k] !== undefined) currentStats[k] += v;
    }
  }
  currentStats.stability = Math.max(0, Math.min(100, currentStats.stability));
  currentStats.speed = Math.max(0, currentStats.speed);
  currentStats.hp = Math.max(0, currentStats.hp);

  const totalCubes = placedModules.length;
  const stabilityPenalty = Math.floor(totalCubes / 5) * 10;
  currentStats.stability = Math.max(0, currentStats.stability - stabilityPenalty);

  updateStatsDisplay();
  updateBonusMalus();

   // ← AJOUTE CETTE LIGNE :
  checkStructuralIntegrity();
}

function updateStatsDisplay() {
  const maxVals = {
    hp: 300,
    fuel: 20,
    cargo: 150,
    speed: 150,
    stability: 100
  };

  for (const [key, max] of Object.entries(maxVals)) {
    const bar = document.getElementById(`bar-${key}`);
    const val = document.getElementById(`val-${key}`);
    if (bar && val) {
      const pct = Math.min(100, (currentStats[key] / max) * 100);
      bar.style.width = pct + '%';

      if (key === 'stability') {
        val.textContent = currentStats[key].toFixed(0) + '%';
      } else {
        val.textContent = currentStats[key];
      }
    }
  }

  const crewMax = composition.crew.length;
  document.getElementById('crew-count').textContent = crewMax;
  document.getElementById('crew-max').textContent = crewMax;
  document.getElementById('moral-value').textContent = (currentStats.moral || 0).toFixed(0);

  const stockCur = composition.stock.reduce((acc, s) => acc + s.qty, 0);
  document.getElementById('stock-count').textContent = stockCur;
  document.getElementById('stock-max').textContent = currentStats.cargo || 10;
}

function updateBonusMalus() {
  const bonusList = document.getElementById('bonus-list');
  const malusList = document.getElementById('malus-list');

  const allBonus = [];
  const allMalus = [];

  for (const pm of placedModules) {
    const def = MODULE_DEFS.find(d => d.id === pm.defId);
    if (!def) continue;
    if (def.bonus) allBonus.push(...def.bonus);
    if (def.malus) allMalus.push(...def.malus);
  }

  bonusList.innerHTML = allBonus.length > 0
    ? allBonus.map(b => `<div class="bonus-item">✓ ${b}</div>`).join('')
    : '<div style="color:#8a7a6a;text-align:center;padding:10px;">Aucun bonus</div>';

  malusList.innerHTML = allMalus.length > 0
    ? allMalus.map(m => `<div class="malus-item">✗ ${m}</div>`).join('')
    : '<div style="color:#8a7a6a;text-align:center;padding:10px;">Aucun malus</div>';
}

// ═══════════════════════════════════════════
// TAB SYSTEM
// ═══════════════════════════════════════════
function initStatsTabs() {
  const tabButtons = document.querySelectorAll('.stats-tab');
  const tabContents = document.querySelectorAll('.stats-tab-content');

  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const tabName = btn.dataset.tab;

      tabButtons.forEach(b => b.classList.remove('active'));
      tabContents.forEach(c => c.classList.remove('active'));

      btn.classList.add('active');
      document.getElementById(`tab-${tabName}`).classList.add('active');
    });
  });
}

// ═══════════════════════════════════════════
// MODAL SYSTEM
// ═══════════════════════════════════════════
function setupModals() {
  const crewBtn = document.getElementById('btn-crew');
  const crewModal = document.getElementById('modal-crew');

  if (crewBtn && crewModal) {
    crewBtn.addEventListener('click', () => {
      crewModal.classList.remove('hidden');
      updateCrewModal();
    });
  }

  const stockBtn = document.getElementById('btn-stock');
  const stockModal = document.getElementById('modal-stock');

  if (stockBtn && stockModal) {
    stockBtn.addEventListener('click', () => {
      stockModal.classList.remove('hidden');
      updateStockModal();
    });
  }

  document.querySelectorAll('.modal-close').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.target.closest('.modal').classList.add('hidden');
    });
  });

  document.querySelectorAll('.modal').forEach(modal => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.add('hidden');
    });
  });
}

function updateCrewModal() {
  const crewList = document.getElementById('crew-list');
  if (!crewList) return;
  const crew = composition.crew || [];

  crewList.innerHTML = crew.length > 0
    ? crew.map((m, i) => `
        <div class="crew-member">
          <div class="crew-name">${m.name || `Membre ${i + 1}`}</div>
          <div class="crew-role">${m.role || 'Sans rôle'}</div>
        </div>
      `).join('')
    : '<div style="color:#8a7a6a;text-align:center;padding:20px;">Aucun équipage</div>';
}

function updateStockModal() {
  const stockList = document.getElementById('stock-list');
  if (!stockList) return;
  const stock = composition.stock || [];

  stockList.innerHTML = stock.length > 0
    ? stock.map(item => `
        <div class="stock-item">
          <div class="stock-name">${item.name}</div>
          <div class="stock-qty">${item.qty} u</div>
        </div>
      `).join('')
    : '<div style="color:#8a7a6a;text-align:center;padding:20px;">Stock vide</div>';
}

// ═══════════════════════════════════════════
// THREE.JS SETUP
// ═══════════════════════════════════════════
const canvas = document.getElementById('three-canvas');
const canvasArea = document.getElementById('canvas-area');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setClearColor(0x0a0a0f);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x0a0a0f, 30, 80);

const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
camera.position.set(0, 6, 14);
camera.lookAt(0, 1, 0);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.enableZoom = false;
controls.dampingFactor = 0.08;
controls.minDistance = 4;
controls.maxDistance = 40;
controls.maxPolarAngle = Math.PI / 2 - 0.05;
controls.target.set(0, 1, 0);

renderer.domElement.addEventListener('wheel', (e) => {
  e.stopImmediatePropagation();
  e.preventDefault();
  const delta = e.deltaY * 0.001;
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  camera.position.addScaledVector(dir, -delta * (camera.position.distanceTo(controls.target)));
}, { passive: false, capture: true });

// Lighting
const ambientLight = new THREE.AmbientLight(0x302010, 1.2);
scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(0xff8c40, 2.5);
sunLight.position.set(10, 20, 8);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 0.5;
sunLight.shadow.camera.far = 60;
sunLight.shadow.camera.left = -20;
sunLight.shadow.camera.right = 20;
sunLight.shadow.camera.top = 20;
sunLight.shadow.camera.bottom = -20;
scene.add(sunLight);

const rimLight = new THREE.DirectionalLight(0x1a3060, 1.0);
rimLight.position.set(-8, 4, -10);
scene.add(rimLight);

// Ground
const groundGeo = new THREE.PlaneGeometry(100, 100);
const groundMat = new THREE.MeshLambertMaterial({ color: 0x0a0a08 });
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.5;
ground.receiveShadow = true;
scene.add(ground);

// ═══════════════════════════════════════════
// WAGON GROUP
// ═══════════════════════════════════════════
const wagonGroup = new THREE.Group();
scene.add(wagonGroup);

const CELL = 1.2;

function gridToWorld(gx, gy) {
  const totalW = Math.max(2, gridMaxX - gridMinX + 1);
  const offsetX = -totalW / 2 * CELL + CELL / 2;
  const x = (gx - gridMinX) * CELL + offsetX;
  const y = gy * CELL + CELL / 2 + 0.1;
  return new THREE.Vector3(x, y, 0);
}

function makeCubeMesh(def, gx, gy) {
  const group = new THREE.Group();
  const w = def.gridW * CELL - 0.06;
  const h = def.gridH * CELL - 0.06;

  const geo = new THREE.BoxGeometry(w, h, CELL - 0.06);
  const color = new THREE.Color(def.color);
  const mat = new THREE.MeshLambertMaterial({ color });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  const edgeGeo = new THREE.EdgesGeometry(geo);
  const edgeMat = new THREE.LineBasicMaterial({ 
    color: 0xffffff, 
    transparent: true, 
    opacity: 0.15 
  });
  group.add(new THREE.LineSegments(edgeGeo, edgeMat));

  const iconTex = makeIconTexture(def.icon, def.color);
  const sprite = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.5),
    new THREE.MeshBasicMaterial({ 
      map: iconTex, 
      transparent: true, 
      depthWrite: false 
    })
  );
  sprite.position.z = CELL / 2 - 0.04;
  group.add(sprite);

  group.userData = { 
    moduleId: def.id, 
    defId: def.id, 
    gridX: gx, 
    gridY: gy, 
    gridW: def.gridW, 
    gridH: def.gridH 
  };
  return group;
}

function makeIconTexture(icon, color) {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  ctx.font = `${size * 0.6}px serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(icon, size / 2, size / 2);
  return new THREE.CanvasTexture(c);
}

function rebuildBaseMeshes() {
  wagonGroup.children.forEach(child => {
    if (child.userData.isBase) return;
    wagonGroup.remove(child);
  });

  placedModules.forEach(pm => {
    const mesh = makeCubeMesh(
      MODULE_DEFS.find(d => d.id === pm.defId),
      pm.gridX, 
      pm.gridY
    );
    const pos = gridToWorld(
      pm.gridX + (pm.gridW - 1) / 2,
      pm.gridY + (pm.gridH - 1) / 2
    );
    mesh.position.copy(pos);
    wagonGroup.add(mesh);
    pm.mesh = mesh;
  });
}

function rebuildWheels() {
  wheelMeshes.forEach(w => wagonGroup.remove(w));
  wheelMeshes = [];

  const wheelRadius = 0.5;
  const spokeCount = 5;
  const axleY = 0.3;
  
  const tireMat = new THREE.MeshLambertMaterial({ color: 0x1a1a1a });
  const woodMat = new THREE.MeshLambertMaterial({ color: 0x8a6a4a });
  const hubMat = new THREE.MeshLambertMaterial({ color: 0x3a3a2a });

  const totalW = Math.max(2, gridMaxX - gridMinX + 1);
  const pairCount = Math.max(2, totalW);
  const startX = -(totalW / 2) * CELL + CELL / 2;

  for (let i = 0; i < pairCount; i++) {
    const wx = startX + i * CELL;
    [-0.75, 0.75].forEach(zOff => {
      const wGrp = new THREE.Group();

      const torus = new THREE.Mesh(
        new THREE.TorusGeometry(wheelRadius, 0.06, 8, 24),
        tireMat
      );
      wGrp.add(torus);

      for (let s = 0; s < spokeCount; s++) {
        const angle = (s / spokeCount) * Math.PI * 2;
        const spoke = new THREE.Mesh(
          new THREE.CylinderGeometry(0.025, 0.025, wheelRadius, 5),
          woodMat
        );
        spoke.rotation.z = angle;
        spoke.position.set(
          Math.sin(angle) * wheelRadius / 2,
          Math.cos(angle) * wheelRadius / 2,
          0
        );
        wGrp.add(spoke);
      }

      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.1, 0.15, 10),
        hubMat
      );
      hub.rotation.x = Math.PI / 2;
      wGrp.add(hub);

      wGrp.rotation.y = 0;
      wGrp.position.set(wx, axleY, zOff);
      wagonGroup.add(wGrp);
      wheelMeshes.push(wGrp);
    });
  }
}

// ═══════════════════════════════════════════
// GHOST
// ═══════════════════════════════════════════
let ghostMesh = null;
let ghostValid = false;

function createGhost(def) {
  removeGhost();
  const w = def.gridW * CELL - 0.06;
  const h = def.gridH * CELL - 0.06;
  const geo = new THREE.BoxGeometry(w, h, CELL - 0.06);
  const mat = new THREE.MeshLambertMaterial({ 
    color: 0x00ff88, 
    transparent: true, 
    opacity: 0.4, 
    depthWrite: false 
  });
  ghostMesh = new THREE.Mesh(geo, mat);
  scene.add(ghostMesh);
}

function removeGhost() {
  if (ghostMesh) { 
    scene.remove(ghostMesh); 
    ghostMesh = null; 
  }
}

function updateGhostPosition(gx, gy, def) {
  if (!ghostMesh) return;
  ghostValid = canPlace(gx, gy, def.gridW, def.gridH);
  ghostMesh.material.color.setHex(ghostValid ? 0x00ff88 : 0xff3232);
  ghostMesh.material.opacity = ghostValid ? 0.4 : 0.25;

  const tmpMinX = Math.min(gridMinX, gx);
  const tmpMaxX = Math.max(gridMaxX, gx + def.gridW - 1);
  const totalW = Math.max(2, tmpMaxX - tmpMinX + 1);
  const offsetX = -totalW / 2 * CELL + CELL / 2;
  const x = (gx - tmpMinX) * CELL + offsetX + (def.gridW - 1) * CELL / 2;
  const y = gy * CELL + CELL / 2 + 0.1 + (def.gridH - 1) * CELL / 2;
  ghostMesh.position.set(x, y, 0);
}

// ═══════════════════════════════════════════
// RAYCASTING
// ═══════════════════════════════════════════
const raycastPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
const raycaster = new THREE.Raycaster();
const mouseWorld = new THREE.Vector3();

function getMouseNDC(e) {
  const rect = canvasArea.getBoundingClientRect();
  return new THREE.Vector2(
    ((e.clientX - rect.left) / rect.width) * 2 - 1,
    -((e.clientY - rect.top) / rect.height) * 2 + 1
  );
}

function worldToGrid(wx, wy, def) {
  const totalW = Math.max(2, gridMaxX - gridMinX + 1);
  const offsetX = -(totalW / 2) * CELL + CELL / 2;
  let gx = Math.round((wx - offsetX) / CELL) + gridMinX - Math.floor(def.gridW / 2);
  let gy = Math.max(0, Math.round((wy - CELL / 2 - 0.1) / CELL) - Math.floor(def.gridH / 2));
  return { gx, gy };
}

// ═══════════════════════════════════════════
// DRAG STATE
// ═══════════════════════════════════════════
let dragging = null;
let lastGhostGX = null, lastGhostGY = null;

// ═══════════════════════════════════════════
// PANEL BUILDER — ACCORDÉON
// ═══════════════════════════════════════════
function buildPanel() {
  const list = document.getElementById('modules-list');
  if (!list) return;
  list.innerHTML = '';

  const categories = [...new Set(MODULE_DEFS.map(d => d.cat))];
  let firstOpen = true;

  categories.forEach(cat => {
    const header = document.createElement('div');
    header.className = 'accordion-header';
    if (firstOpen) header.classList.add('active');
    header.innerHTML = `<span>${cat}</span><span class="accordion-arrow">▼</span>`;

    const content = document.createElement('div');
    content.className = 'accordion-content';
    if (firstOpen) content.classList.add('open');

    const modules = MODULE_DEFS.filter(d => d.cat === cat);
    modules.forEach(def => {
      const item = document.createElement('div');
      item.className = 'module-item';
      item.dataset.defId = def.id;
      item.innerHTML = `<span class="module-icon">${def.icon}</span><span class="module-name">${def.name}</span>`;
      item.style.borderLeft = `3px solid ${def.color}`;

      item.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        dragging = { def };
        createGhost(def);
      });

      content.appendChild(item);
    });

    header.addEventListener('click', () => {
      const isOpen = content.classList.contains('open');
      list.querySelectorAll('.accordion-content').forEach(c => c.classList.remove('open'));
      list.querySelectorAll('.accordion-header').forEach(h => h.classList.remove('active'));
      if (!isOpen) {
        content.classList.add('open');
        header.classList.add('active');
      }
    });

    list.appendChild(header);
    list.appendChild(content);
    firstOpen = false;
  });
}

// ═══════════════════════════════════════════
// TOOLTIP SYSTEM
// ═══════════════════════════════════════════
const tooltip = document.createElement('div');
tooltip.id = 'module-tooltip';
tooltip.style.cssText = `
  position: fixed;
  background: rgba(0,0,0,0.95);
  color: #fff;
  padding: 12px;
  border-radius: 4px;
  font-size: 12px;
  pointer-events: none;
  z-index: 10000;
  display: none;
  max-width: 250px;
  border: 1px solid #ff6b1a;
`;
document.body.appendChild(tooltip);

function showTooltip(e, def) {
  let html = `<strong style="color:${def.color}">${def.icon} ${def.name}</strong>`;
  html += `<div style="font-size:11px; color:#aaa; margin-top:4px;">${def.gridW}x${def.gridH}</div>`;
  
  if (def.bonus?.length) {
    html += `<div style="color:#4aff8a; margin-top:6px;">✓ ${def.bonus.join('<br>✓ ')}</div>`;
  }
  if (def.malus?.length) {
    html += `<div style="color:#ff6b6b;">✗ ${def.malus.join('<br>✗ ')}</div>`;
  }
  if (def.desc) {
    html += `<div style="font-size:11px; color:#ccc; margin-top:6px; font-style:italic;">"${def.desc}"</div>`;
  }
  
  tooltip.innerHTML = html;
  tooltip.style.display = 'block';
  moveTooltip(e);
}

function moveTooltip(e) {
  tooltip.style.left = (e.clientX + 15) + 'px';
  tooltip.style.top = (e.clientY + 15) + 'px';
}

function hideTooltip() {
  tooltip.style.display = 'none';
}

// ⬇️ AJOUTE CETTE FONCTION AVANT initModuleItemTooltips
function createSidebarTooltip() {
  const tooltip = document.createElement('div');
  tooltip.id = 'sidebar-tooltip';
  tooltip.style.cssText = `
    position: fixed !important;
    background: rgba(0,0,0,0.95);
    color: #fff;
    padding: 12px;
    border-radius: 4px;
    font-size: 12px;
    pointer-events: none;
    z-index: 99999 !important;
    display: none;
    max-width: 250px;
    border: 2px solid #ff6b1a;
    box-shadow: 0 0 10px rgba(255, 107, 26, 0.8);
  `;
  document.documentElement.appendChild(tooltip);
  return tooltip;
}

let sidebarTooltip = createSidebarTooltip();

function showSidebarTooltip(e, def) {
  console.log('📍 showSidebarTooltip called for:', def.name);
  
  let html = `<strong style="color:${def.color}">${def.icon} ${def.name}</strong>`;
  html += `<div style="font-size:11px; color:#aaa; margin-top:4px;">${def.gridW}x${def.gridH}</div>`;

  if (def.bonus?.length) {
    html += `<div style="color:#4aff8a; margin-top:6px;">✓ ${def.bonus.join('<br>✓ ')}</div>`;
  }
  if (def.malus?.length) {
    html += `<div style="color:#ff6b6b;">✗ ${def.malus.join('<br>✗ ')}</div>`;
  }
  if (def.desc) {
    html += `<div style="font-size:11px; color:#ccc; margin-top:6px; font-style:italic;">"${def.desc}"</div>`;
  }

  sidebarTooltip.innerHTML = html;
  sidebarTooltip.style.display = 'block';
  moveSidebarTooltip(e);
}

function moveSidebarTooltip(e) {
  sidebarTooltip.style.left = (e.clientX + 10) + 'px';
  sidebarTooltip.style.top = (e.clientY + 10) + 'px';
}

function hideSidebarTooltip() {
  sidebarTooltip.style.display = 'none';
}

// ⬇️ PUIS CHANGE initModuleItemTooltips
function initModuleItemTooltips() {
  console.log('🔍 initModuleItemTooltips called');

  const items = document.querySelectorAll('.module-item');
  console.log('📦 Items found:', items.length);

  items.forEach(item => {
    const defId = item.dataset.defId;
    console.log('📌 Setting tooltip for:', defId);

    const def = MODULE_DEFS.find(d => d.id === defId);
    if (!def) {
      console.warn('⚠️ Def not found for:', defId);
      return;
    }

    item.addEventListener('mouseenter', (e) => {
      console.log('🖱️ Hover on:', defId);
      showSidebarTooltip(e, def);  // ← CHANGE ICI
    });

    item.addEventListener('mousemove', moveSidebarTooltip);  // ← ET ICI
    item.addEventListener('mouseleave', hideSidebarTooltip);  // ← ET ICI
  });
}



// ═══════════════════════════════════════════
// MOUSE EVENTS
// ═══════════════════════════════════════════
window.addEventListener('mousemove', e => {
  if (dragging) {
    controls.enabled = false;
    const ndc = getMouseNDC(e);
    raycaster.setFromCamera(ndc, camera);
    raycaster.ray.intersectPlane(raycastPlane, mouseWorld);
    const { gx, gy } = worldToGrid(mouseWorld.x, mouseWorld.y, dragging.def);
    lastGhostGX = gx;
    lastGhostGY = gy;
    updateGhostPosition(gx, gy, dragging.def);
    return;
  }
  controls.enabled = true;

  const ndc = getMouseNDC(e);
  raycaster.setFromCamera(ndc, camera);
  const meshes = [];
  wagonGroup.traverse(c => { 
    if (c.isMesh) meshes.push(c); 
  });
  const hits = raycaster.intersectObjects(meshes);

  if (hits.length > 0) {
    let hit = hits[0].object;
    while (hit && !hit.userData.defId) hit = hit.parent;
    if (hit && hit.userData.defId) {
      const def = MODULE_DEFS.find(d => d.id === hit.userData.defId);
      if (def) { 
        showTooltip(e, def); 
        return; 
      }
    }
  }
  hideTooltip();
});

window.addEventListener('mouseup', e => {
  if (!dragging) return;
  if (e.button === 0) {
    const rect = canvasArea.getBoundingClientRect();
    const inCanvas = e.clientX >= rect.left && e.clientX <= rect.right &&
                     e.clientY >= rect.top && e.clientY <= rect.bottom;
    if (inCanvas && ghostValid && lastGhostGX !== null) {
      placeModule(dragging.def, lastGhostGX, lastGhostGY);
    }
  }
  removeGhost();
  dragging = null;
  lastGhostGX = null;
  lastGhostGY = null;
});

function placeModule(def, gx, gy) {
  markCells(gx, gy, def.gridW, def.gridH, true);
  const mesh = makeCubeMesh(def, gx, gy);
  gridMinX = Math.min(gridMinX, gx);
  gridMaxX = Math.max(gridMaxX, gx + def.gridW - 1);
  gridMaxY = Math.max(gridMaxY, gy + def.gridH - 1);
  const pos = gridToWorld(gx + (def.gridW - 1) / 2, gy + (def.gridH - 1) / 2);
  mesh.position.copy(pos);
  wagonGroup.add(mesh);
  placedModules.push({ 
    defId: def.id, 
    gridX: gx, 
    gridY: gy, 
    gridW: def.gridW, 
    gridH: def.gridH, 
    mesh 
  });
  repositionAllMeshes();
  rebuildWheels();
  recomputeStats();
}

function repositionAllMeshes() {
  wagonGroup.traverse(child => {
    if (!child.userData || child.userData.gridX === undefined) return;
    const { gridX: gx, gridY: gy, gridW: gw = 1, gridH: gh = 1 } = child.userData;
    const pos = gridToWorld(gx + (gw - 1) / 2, gy + (gh - 1) / 2);
    child.position.copy(pos);
  });
}

canvasArea.addEventListener('contextmenu', e => {
  e.preventDefault();
  const ndc = getMouseNDC(e);
  raycaster.setFromCamera(ndc, camera);
  const meshes = [];
  wagonGroup.traverse(c => { 
    if (c.isMesh) meshes.push(c); 
  });
  const hits = raycaster.intersectObjects(meshes);

  if (hits.length > 0) {
    let hit = hits[0].object;
    while (hit && !hit.userData.moduleId) hit = hit.parent;
    if (hit && hit.userData.moduleId && !hit.userData.isBase) {
      removeModule(hit);
    }
  }
});

function removeModule(meshGroup) {
  const { gridX, gridY, gridW, gridH } = meshGroup.userData;
  markCells(gridX, gridY, gridW, gridH, false);
  wagonGroup.remove(meshGroup);
  placedModules = placedModules.filter(m => m.mesh !== meshGroup);
  updateGridBounds();
  rebuildWheels();
  recomputeStats();
}

// ═══════════════════════════════════════════
// RESIZE
// ═══════════════════════════════════════════
function onResize() {
  const w = canvasArea.clientWidth;
  const h = canvasArea.clientHeight;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', onResize);
onResize();

// ═══════════════════════════════════════════
// STRUCTURAL INTEGRITY CHECK
// ═══════════════════════════════════════════
const STABILITY_CRITICAL = 30; // Seuil critique
let isWagonCollapsed = false;

function checkStructuralIntegrity() {
  if (currentStats.stability <= STABILITY_CRITICAL && !isWagonCollapsed) {
    collapseWagon();
  }
}

function collapseWagon() {
  isWagonCollapsed = true;
  console.log('💥 LA STRUCTURE S\'ÉCROULE !');
  
  // Désactiver le drag & drop
  controls.enabled = false;
  
  // Ajouter un gros message d'erreur
  const crashMsg = document.createElement('div');
  crashMsg.id = 'crash-message';
  crashMsg.innerHTML = `
    <div class="crash-overlay">
      <h1>💥 EFFONDREMENT STRUCTURAL</h1>
      <p>Votre construction était trop instable !</p>
      <p>Stabilité : ${currentStats.stability.toFixed(0)}%</p>
      <button onclick="location.reload()">Recommencer</button>
    </div>
  `;
  crashMsg.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0,0,0,0.8);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 10000;
    backdrop-filter: blur(5px);
  `;
  
  const overlay = crashMsg.querySelector('.crash-overlay');
  overlay.style.cssText = `
    background: #1a1a1a;
    border: 3px solid #ff3232;
    padding: 40px;
    border-radius: 8px;
    text-align: center;
    color: #fff;
    box-shadow: 0 0 20px rgba(255, 50, 50, 0.8);
  `;
  
  overlay.querySelector('h1').style.cssText = `
    color: #ff3232;
    font-size: 2.5em;
    margin-bottom: 20px;
    text-shadow: 0 0 10px #ff3232;
  `;
  
  overlay.querySelector('button').style.cssText = `
    margin-top: 20px;
    padding: 12px 30px;
    background: #ff3232;
    color: #fff;
    border: none;
    border-radius: 4px;
    font-size: 1.1em;
    cursor: pointer;
    transition: all 0.3s;
  `;
  
  overlay.querySelector('button').addEventListener('mouseover', (e) => {
    e.target.style.background = '#ff5252';
  });
  
  overlay.querySelector('button').addEventListener('mouseout', (e) => {
    e.target.style.background = '#ff3232';
  });
  
  document.body.appendChild(crashMsg);
  
  // Animation du collapse des cubes
  placedModules.forEach((pm, index) => {
    const mesh = pm.mesh;
    if (!mesh) return;
    
    const delay = (pm.gridY / 10) * 0.1; // Plus haut = tombe plus tard
    
  
    gsap.to(mesh.position, {
      y: mesh.position.y - 15,
      duration: 1.5,
      delay: delay,
      ease: 'power2.in'
    });
    
    gsap.to(mesh.rotation, {
      x: (Math.random() - 0.5) * Math.PI * 2,
      y: (Math.random() - 0.5) * Math.PI * 2,
      z: (Math.random() - 0.5) * Math.PI * 2,
      duration: 1.5,
      delay: delay
    });
  });
}

// ═══════════════════════════════════════════
// INIT
// ═══════════════════════════════════════════
buildBaseWagon();
buildPanel();
initModuleItemTooltips();
initStatsTabs();
setupModals();
rebuildWheels();
recomputeStats();


// ═══════════════════════════════════════════
// ANIMATE
// ═══════════════════════════════════════════
let time = 0;
function animate() {
  requestAnimationFrame(animate);
  time += 0.01;
  wagonGroup.position.y = Math.sin(time * 0.8) * 0.015;
  controls.update();
  renderer.render(scene, camera);
}
animate();

console.log('%c🚂 DUST CARAVAN', 'color:#ff6b1a;font-size:18px;font-weight:bold');

// ═══════════════════════════════════════════
// DRAGGABLE STATS PANEL
// ═══════════════════════════════════════════
const statsOverlay = document.getElementById('stats-overlay');
let isDragging = false;
let dragOffsetX = 0;
let dragOffsetY = 0;

statsOverlay.addEventListener('mouseenter', () => {
  statsOverlay.style.cursor = 'grab';
});

statsOverlay.addEventListener('mouseleave', () => {
  if (!isDragging) statsOverlay.style.cursor = 'default';
});

statsOverlay.addEventListener('mousedown', (e) => {
  if (e.target.tagName === 'BUTTON' || e.target.tagName === 'INPUT') return;
  
  isDragging = true;
  statsOverlay.style.cursor = 'grabbing';
  
  dragOffsetX = e.clientX - statsOverlay.offsetLeft;
  dragOffsetY = e.clientY - statsOverlay.offsetTop;
});

document.addEventListener('mousemove', (e) => {
  if (!isDragging) return;
  
  let newX = e.clientX - dragOffsetX;
  let newY = e.clientY - dragOffsetY;
  
  newX = Math.max(0, Math.min(newX, window.innerWidth - statsOverlay.offsetWidth));
  newY = Math.max(0, Math.min(newY, window.innerHeight - statsOverlay.offsetHeight));
  
  statsOverlay.style.left = newX + 'px';
  statsOverlay.style.right = 'auto';
  statsOverlay.style.top = newY + 'px';
});

document.addEventListener('mouseup', () => {
  isDragging = false;
  statsOverlay.style.cursor = 'grab';
});

