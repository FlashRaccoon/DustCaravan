function showLocationModal(node) {
  const modal = document.getElementById('modal-location');
  document.getElementById('location-title').textContent = node.name;
  document.getElementById('location-desc').textContent = node.desc;

  const stats = document.getElementById('location-stats');
  stats.innerHTML = '<div class="modal-row"><span class="modal-label">Type:</span><span class="modal-value">' + node.type.toUpperCase() + '</span></div>';

  const actions = document.getElementById('location-actions');
  const level = levels[currentLevel];
  let isAdjacent = false;
  
  for (let i = 0; i < level.connections.length; i++) {
    const conn = level.connections[i];
    if ((conn[0] === gameState.position && conn[1] === node.id) ||
        (conn[1] === gameState.position && conn[0] === node.id)) {
      isAdjacent = true;
      break;
    }
  }

  if (isAdjacent && currentLevel === gameState.level) {
    actions.innerHTML = 
      '<button class="modal-btn" onclick="travelTo(' + node.id + ')">✅ Voyager vers ' + node.name + '</button>' +
      '<button class="modal-btn" onclick="closeModal(\'modal-location\')">❌ Annuler</button>';
  } else {
    actions.innerHTML = 
      '<div class="modal-text">Non adjacent à votre position</div>' +
      '<button class="modal-btn" onclick="closeModal(\'modal-location\')">❌ Fermer</button>';
  }

  modal.classList.add('open');
}

function travelTo(nodeId) {
  const node = levels[currentLevel].nodes[nodeId];
  gameState.position = nodeId;
  gameState.fuel -= 10;
  addLog('🚗 Arrivé à ' + node.name, 'good');
  closeModal('modal-location');
  updateUI();
  drawMap();
}

function actionDrink() {
  gameState.health = Math.min(100, gameState.health + 30);
  addLog('💧 Eau bue: santé +30', 'good');
  updateUI();
}

function actionLoot() {
  const items = ['Cristal', 'Métal rare', 'Or'];
  const item = items[Math.floor(Math.random() * items.length)];
  const gold = Math.floor(Math.random() * 100) + 50;
  gameState.gold += gold;
  addLog('🔍 Butin: ' + item + ' (+' + gold + ' or)', 'good');
  updateUI();
}

function actionMine() {
  const ore = Math.floor(Math.random() * 3) + 1;
  addLog('⛏️ Mine: +' + ore + ' minerai', 'good');
  updateUI();
}

function actionExplore() {
  const finds = ['artefact', 'cristal', 'ancient scroll'];
  const find = finds[Math.floor(Math.random() * finds.length)];
  addLog('🔎 Découverte: ' + find, 'good');
  updateUI();
}

function changeLevel() {
  gameState.level = (gameState.level + 1) % Object.keys(levels).length;
  gameState.position = 0;
  offsetX = 0;
  offsetY = 0;
  zoomLevel = 1;
  addLog('⬇️ Changement de niveau', 'event');
  currentLevel = gameState.level;
  updateLevelTabs();
  updateLocalActions();
  updateUI();
  drawMap();
}

function openActionsModal() {
  const modal = document.getElementById('modal-actions');
  const list = document.getElementById('actions-list');
  list.innerHTML = '<button class="modal-btn" onclick="actionBuy()">Acheter (+ressources)</button><button class="modal-btn" onclick="actionSell()">Vendre (-ressources)</button>';
  modal.classList.add('open');
}

function actionBuy() {
  if (gameState.gold < 100) {
    addLog('❌ Or insuffisant!', 'danger');
    return;
  }
  gameState.gold -= 100;
  gameState.cargo.push({ name: 'Goods', weight: 50 });
  addLog('🛒 Achat effectué', 'good');
  closeModal('modal-actions');
  updateUI();
}

function actionSell() {
  if (gameState.cargo.length > 0) {
    gameState.cargo.pop();
    gameState.gold += 100;
    addLog('💵 Vente effectuée', 'good');
  } else {
    addLog('❌ Pas de cargo à vendre!', 'danger');
  }
  closeModal('modal-actions');
  updateUI();
}

function openWagonModal(tab) {
  tab = tab || 'config';
  document.getElementById('modal-wagon').classList.add('open');
  switchWagonTab(null, tab);
}

function switchWagonTab(evt, tab) {
  const tabs = document.querySelectorAll('#modal-wagon .tab-content');
  for (let i = 0; i < tabs.length; i++) {
    tabs[i].classList.remove('active');
  }
  
  const btnTabs = document.querySelectorAll('#modal-wagon .modal-tab');
  for (let i = 0; i < btnTabs.length; i++) {
    btnTabs[i].classList.remove('active');
  }
  
  document.getElementById('wagon-' + tab).classList.add('active');
  if (evt) {
    evt.target.classList.add('active');
  } else {
    btnTabs[0].classList.add('active');
  }

  if (tab === 'cargo') {
    const cargoList = document.getElementById('cargo-list');
    let html = '';
    for (let i = 0; i < gameState.cargo.length; i++) {
      const item = gameState.cargo[i];
      html += '<div class="modal-row"><span class="modal-label">' + item.name + ':</span><span class="modal-value">' + item.weight + ' kg</span></div>';
    }
    cargoList.innerHTML = html;
  } else if (tab === 'crew') {
    const crewList = document.getElementById('crew-list');
    let html = '';
    for (let i = 0; i < gameState.crew.length; i++) {
      const member = gameState.crew[i];
      html += '<div class="modal-row"><span class="modal-label">' + member.name + ' (' + member.role + ')</span><span class="modal-value">Skill: ' + member.skill + '</span></div>';
    }
    crewList.innerHTML = html;
  }
}

function repairWagon() {
  if (gameState.gold < 200) {
    addLog('❌ Or insuffisant pour la réparation!', 'danger');
    return;
  }
  gameState.health = Math.min(100, gameState.health + 50);
  gameState.gold -= 200;
  addLog('🔧 Wagon réparé!', 'good');
  updateUI();
}

function refuelWagon() {
  if (gameState.gold < 150) {
    addLog('❌ Or insuffisant pour le ravitaillement!', 'danger');
    return;
  }
  gameState.fuel = Math.min(gameState.maxFuel, gameState.fuel + 50);
  gameState.gold -= 150;
  addLog('⛽ Wagon ravitaillé!', 'good');
  updateUI();
}

function recruitCrew() {
  if (gameState.gold < 200) {
    addLog('❌ Or insuffisant pour recruter!', 'danger');
    return;
  }
  gameState.gold -= 200;
  const names = ['Marcus', 'Elena', 'Zack', 'Lara', 'Nox'];
  const roles = ['Gunner', 'Scout', 'Navigator', 'Engineer'];
  const newMember = {
    name: names[Math.floor(Math.random() * names.length)],
    role: roles[Math.floor(Math.random() * roles.length)],
    skill: Math.floor(Math.random() * 40) + 60
  };
  gameState.crew.push(newMember);
  addLog('👥 ' + newMember.name + ' recrue!', 'good');
  switchWagonTab(null, 'crew');
}
