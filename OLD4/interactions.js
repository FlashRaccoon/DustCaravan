// ======================
// DRAG & DROP + HOVER + CLIC DROIT
// ======================

const tooltip = document.getElementById('tooltip');
const contextMenu = document.getElementById('context-menu');
const dragGhost = document.getElementById('drag-ghost');
const viewport = document.getElementById('viewport');

let draggedModule = null;
let selectedMesh = null;

// --- RAYCASTER ---
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

function getMouseNDC(e) {
  const rect = canvas.getBoundingClientRect();
  mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
}

function getIntersectedModule(e) {
  getMouseNDC(e);
  raycaster.setFromCamera(mouse, camera);
  const meshes = Object.values(placedModules).filter((v, i, a) => a.indexOf(v) === i);
  const hits = raycaster.intersectObjects(meshes);
  return hits.length ? hits[0].object : null;
}

// --- DRAG depuis le panneau ---
document.querySelectorAll('.module-card').forEach(card => {
  card.addEventListener('dragstart', e => {
    draggedModule = findModuleById(card.dataset.moduleId);
    dragGhost.textContent = draggedModule.name;
    dragGhost.style.display = 'block';
    e.dataTransfer.effectAllowed = 'copy';
  });
  card.addEventListener('dragend', () => {
    dragGhost.style.display = 'none';
    draggedModule = null;
  });
});

document.addEventListener('dragover', e => {
  dragGhost.style.left = e.clientX + 12 + 'px';
  dragGhost.style.top = e.clientY + 12 + 'px';
});

viewport.addEventListener('dragover', e => { e.preventDefault(); });

viewport.addEventListener('drop', e => {
  e.preventDefault();
  if (!draggedModule) return;

  getMouseNDC(e);
  raycaster.setFromCamera(mouse, camera);

  // Intersection avec le plan Y=0.3 (dessus du châssis)
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.3);
  const target = new THREE.Vector3();
  raycaster.ray.intersectPlane(plane, target);

  if (!target) return;

  // Convertir en cellule grille
  const gridX = Math.floor(target.x + GRID_COLS / 2);
  const gridY = Math.floor(target.y);

  if (gridX < 0 || gridX >= GRID_COLS || gridY < 0 || gridY >= GRID_ROWS) return;

  placeModule(draggedModule, gridX, Math.max(0, gridY));
});

// --- TOOLTIP hover ---
canvas.addEventListener('mousemove', e => {
  const mesh = getIntersectedModule(e);
  if (mesh) {
    const def = mesh.userData.moduleDef;
    tooltip.innerHTML = `<strong>${def.name}</strong><br>${def.tooltip.replace(/\n/g, '<br>')}`;
    tooltip.style.display = 'block';
    tooltip.style.left = e.clientX + 15 + 'px';
    tooltip.style.top = e.clientY + 15 + 'px';
  } else {
    tooltip.style.display = 'none';
  }
});
canvas.addEventListener('mouseleave', () => { tooltip.style.display = 'none'; });

// --- CLIC DROIT → menu contextuel ---
canvas.addEventListener('contextmenu', e => {
  e.preventDefault();
  const mesh = getIntersectedModule(e);
  if (!mesh) { contextMenu.style.display = 'none'; return; }
  selectedMesh = mesh;
  contextMenu.style.display = 'block';
  contextMenu.style.left = e.clientX + 'px';
  contextMenu.style.top = e.clientY + 'px';
});

document.getElementById('ctx-delete').addEventListener('click', () => {
  if (selectedMesh) { removeModule(selectedMesh); selectedMesh = null; }
  contextMenu.style.display = 'none';
});

document.getElementById('ctx-rotate').addEventListener('click', () => {
  if (selectedMesh) {
    selectedMesh.rotation.y += Math.PI / 2;
  }
  contextMenu.style.display = 'none';
});

document.addEventListener('click', () => { contextMenu.style.display = 'none'; });

// --- UTILITAIRE ---
function findModuleById(id) {
  for (const cat of MODULE_CATEGORIES)
    for (const mod of cat.modules)
      if (mod.id === id) return mod;
  return null;
}
