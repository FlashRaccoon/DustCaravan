function triggerRandomEvent() {
  const events = [
    { title: '⛈️ Tempête!', text: 'Une tempête de sable vous bloque le chemin!', choices: [
      { text: '⏰ Attendre', fn: function() { gameState.day += 1; addLog('⏰ Tempête passée', 'info'); closeModal('modal-event'); updateUI(); } },
      { text: '🏃 Forcer', fn: function() { gameState.health -= 20; addLog('❌ Dégâts causés', 'danger'); closeModal('modal-event'); updateUI(); } }
    ]},
    { title: '🦂 Créatures!', text: 'Des scorpions géants arrivent!', choices: [
      { text: '⚔️ Combattre', fn: function() { gameState.ammo -= 20; gameState.morale -= 10; addLog('⚔️ Combat rude', 'event'); closeModal('modal-event'); updateUI(); } },
      { text: '🏃 Fuir', fn: function() { gameState.fuel -= 10; addLog('🏃 Fuite réussie', 'good'); closeModal('modal-event'); updateUI(); } }
    ]},
    { title: '👨🌾 Pèlerins', text: 'Des pèlerins vous demandent de l\'aide!', choices: [
      { text: '❤️ Aider', fn: function() { gameState.gold += 150; gameState.morale += 20; addLog('❤️ Aide gratifiante', 'good'); closeModal('modal-event'); updateUI(); } },
      { text: '🚶 Ignorer', fn: function() { gameState.morale -= 5; addLog('😔 Culpabilité', 'info'); closeModal('modal-event'); updateUI(); } }
    ]}
  ];

  const event = events[Math.floor(Math.random() * events.length)];
  showEventModal(event);
}

function showEventModal(event) {
  const modal = document.getElementById('modal-event');
  document.getElementById('event-title').textContent = event.title;
  document.getElementById('event-text').textContent = event.text;
  
  const choicesDiv = document.getElementById('event-choices');
  choicesDiv.innerHTML = '';
  
  for (let i = 0; i < event.choices.length; i++) {
    const choice = event.choices[i];
    const btn = document.createElement('button');
    btn.className = 'modal-btn';
    btn.textContent = choice.text;
    btn.onclick = choice.fn;
    choicesDiv.appendChild(btn);
  }
  
  modal.classList.add('open');
}
