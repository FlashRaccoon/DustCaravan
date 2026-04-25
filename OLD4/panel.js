// ======================
// PANNEAU LATÉRAL
// ======================

const accordion = document.getElementById('accordion');

MODULE_CATEGORIES.forEach(category => {
  // En-tête
  const header = document.createElement('div');
  header.className = 'accordion-header';
  header.textContent = category.name;

  // Contenu
  const content = document.createElement('div');
  content.className = 'accordion-content open';

  category.modules.forEach(mod => {
    const card = document.createElement('div');
    card.className = 'module-card';
    card.draggable = true;
    card.dataset.moduleId = mod.id;

    // Couleur indicative
    const swatch = document.createElement('span');
    swatch.className = 'module-swatch';
    swatch.style.background = '#' + mod.color.toString(16).padStart(6, '0');

    const label = document.createElement('span');
    label.textContent = mod.name;

    card.appendChild(swatch);
    card.appendChild(label);
    content.appendChild(card);
  });

  // Toggle accordéon
  header.addEventListener('click', () => {
    content.classList.toggle('open');
    header.classList.toggle('collapsed');
  });

  accordion.appendChild(header);
  accordion.appendChild(content);
});
