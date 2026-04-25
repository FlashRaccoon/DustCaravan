// ======================
// CALCUL ET AFFICHAGE DES STATS
// ======================

function updateStats() {
  const totals = { weight: 0, speed: 0, capacity: 0, cost: 0 };

  // Dédoublonner les meshes
  const seen = new Set();
  Object.values(placedModules).forEach(mesh => {
    if (seen.has(mesh)) return;
    seen.add(mesh);
    const s = mesh.userData.moduleDef.stats;
    totals.weight   += s.weight   || 0;
    totals.speed    += s.speed    || 0;
    totals.capacity += s.capacity || 0;
    totals.cost     += s.cost     || 0;
  });

  document.getElementById('stat-weight').textContent   = `Poids : ${totals.weight} kg`;
  document.getElementById('stat-speed').textContent    = `Vitesse : ${totals.speed > 0 ? '+' : ''}${totals.speed}`;
  document.getElementById('stat-capacity').textContent = `Capacité : ${totals.capacity}`;
  document.getElementById('stat-cost').textContent     = `Coût : ${totals.cost} ¤`;
}
