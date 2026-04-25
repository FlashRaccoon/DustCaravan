function initGame() {
  const canvas = document.getElementById('canvas');
  if (!canvas) {
    console.error('Canvas not found!');
    return;
  }
  ctx = canvas.getContext('2d');
  resizeCanvas();
  updateLevelTabs();
  updateUI();
  addLog('🏜️ Caravane prête. Bonne route, chef!', 'event');
  addLog('Le Buggy Scorpion nécessite des réparations.', 'danger');
  addLog('2 niveaux disponibles à explorer.', 'info');
  
  window.addEventListener('resize', resizeCanvas);
}

function updateUI() {
  document.getElementById('fuel-display').textContent = Math.ceil(gameState.fuel);
  document.getElementById('health-display').textContent = gameState.health;
  document.getElementById('gold-display').textContent = gameState.gold;
  document.getElementById('morale-display').textContent = gameState.morale;
  
  document.getElementById('wagon-name').textContent = 'Buggy Scorpion';
  document.getElementById('wagon-fuel').textContent = Math.ceil(gameState.fuel) + '/' + gameState.maxFuel;
  document.getElementById('wagon-health').textContent = gameState.health + '/' + gameState.maxHealth;
  document.getElementById('wagon-armor').textContent = gameState.armor;
  document.getElementById('wagon-ammo').textContent = gameState.ammo;
  document.getElementById('wagon-speed').textContent = '80 km/h';
  
  let cargoWeight = 0;
  for (let i = 0; i < gameState.cargo.length; i++) {
    cargoWeight += gameState.cargo[i].weight;
  }
  document.getElementById('cargo-capacity').textContent = cargoWeight + '/500 kg';
  
  updateLocalActions();
}

function updateLevelTabs() {
  const tabsDiv = document.getElementById('map-tabs');
  tabsDiv.innerHTML = '';
  
  for (let levelId in levels) {
    const tab = document.createElement('div');
    tab.className = 'map-tab' + (parseInt(levelId) === currentLevel ? ' active' : '');
    tab.textContent = levels[levelId].name;
    tab.onclick = function() { changeLevel(parseInt(levelId)); };
    tabsDiv.appendChild(tab);
  }
}

function addLog(msg, type) {
  const journal = document.getElementById('journal');
  const entry = document.createElement('div');
  entry.className = 'log-entry ' + (type || 'info');
  entry.textContent = msg;
  journal.insertBefore(entry, journal.firstChild);
  
  if (journal.children.length > 30) {
    journal.removeChild(journal.lastChild);
  }
}

function closeModal(modalId) {
  document.getElementById(modalId).classList.remove('open');
}

function updateLocalActions() {
  const node = levels[gameState.level].nodes[gameState.position];
  const actionsDiv = document.getElementById('local-actions');
  actionsDiv.innerHTML = '';

  const actions = [];
  
  if (node.type === 'water') {
    actions.push({ label: '💧 Boire', fn: 'actionDrink()' });
  } else if (node.type === 'resource') {
    actions.push({ label: '⛏️ Miner', fn: 'actionMine()' });
  } else if (node.type === 'loot') {
    actions.push({ label: '🔍 Fouiller', fn: 'actionLoot()' });
  } else if (node.type === 'trade') {
    actions.push({ label: '🛒 Commercer', fn: 'openActionsModal()' });
  } else if (node.type === 'mystery') {
    actions.push({ label: '🔎 Explorer', fn: 'actionExplore()' });
  } else if (node.type === 'passage') {
    actions.push({ label: '⬇️ Descendre', fn: 'changeLevel()' });
  }

  for (let i = 0; i < actions.length; i++) {
    const btn = document.createElement('button');
    btn.className = 'btn';
    btn.textContent = actions[i].label;
    btn.onclick = new Function(actions[i].fn);
    actionsDiv.appendChild(btn);
  }
}

function toggleGodMode() {
  gameState.godMode = !gameState.godMode;
  const btn = document.getElementById('god-mode-btn');
  
  if (gameState.godMode) {
    btn.classList.add('god-active');
    btn.textContent = 'GOD MODE ON';
    gameState.fuel = gameState.maxFuel;
    gameState.health = gameState.maxHealth;
    gameState.gold = 9999;
    gameState.morale = 100;
    gameState.ammo = 999;
    addLog('⚡ GOD MODE ACTIVÉ', 'event');
  } else {
    btn.classList.remove('god-active');
    btn.textContent = 'GOD MODE';
    addLog('⚡ GOD MODE DÉSACTIVÉ', 'info');
  }
  
  updateUI();
}
