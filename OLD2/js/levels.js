const levels = {
  0: {
    name: 'Désert du Silence',
    nodes: [
      { id: 0, name: 'Camp', x: 100, y: 150, type: 'base', desc: 'Votre camp de départ.' },
      { id: 1, name: 'Oasis Nord', x: 200, y: 80, type: 'water', desc: 'Une oasis fraîche.' },
      { id: 2, name: 'Ruines Antiques', x: 350, y: 120, type: 'mystery', desc: 'Ruines mystérieuses.' },
      { id: 3, name: 'Mines de Sel', x: 120, y: 250, type: 'resource', desc: 'Mines de sel.' },
      { id: 4, name: 'Trésor Enterré', x: 300, y: 280, type: 'loot', desc: 'Un trésor y dort.' },
      { id: 5, name: 'Canyon Perdu', x: 420, y: 200, type: 'passage', desc: 'Mène au niveau 2.' },
      { id: 6, name: 'Épave', x: 500, y: 100, type: 'resource', desc: 'Épave de vaisseau.' },
      { id: 7, name: 'Marché du Désert', x: 250, y: 350, type: 'trade', desc: 'Marché actif.' },
      { id: 8, name: 'Falaise Rocheuse', x: 480, y: 320, type: 'danger', desc: 'Zone dangereuse.' },
      { id: 9, name: 'Source Souterraine', x: 380, y: 420, type: 'water', desc: 'Eau souterraine.' },
      { id: 10, name: 'Refuge Abandonné', x: 50, y: 380, type: 'passage', desc: 'Refuge secret.' },
      { id: 11, name: 'Temple Oublié', x: 200, y: 450, type: 'mystery', desc: 'Temple ancien.' },
      { id: 12, name: 'Rochers Pointus', x: 480, y: 450, type: 'danger', desc: 'Rochers dangereux.' },
      { id: 13, name: 'Dunes Infinies', x: 300, y: 450, type: 'danger', desc: 'Dunes sans fin.' },
      { id: 14, name: 'Oasis Centrale', x: 350, y: 320, type: 'water', desc: 'Grande oasis.' }
    ],
    connections: [
      [0, 1], [0, 3], [0, 10],
      [1, 2], [1, 11], [1, 14],
      [2, 5], [2, 7],
      [3, 4], [3, 8], [3, 14],
      [4, 12], [4, 9],
      [5, 7], [5, 6],
      [6, 8], [6, 9],
      [7, 2],
      [8, 13], [8, 12],
      [9, 13], [9, 12],
      [10, 0], [10, 3],
      [11, 14], [11, 4],
      [12, 13],
      [13, 14],
      [14, 11]
    ]
  },
  1: {
    name: 'Canyons Centraux',
    nodes: [
      { id: 0, name: 'Entrée Canyon', x: 150, y: 200, type: 'passage', desc: 'Entrée du canyon.' },
      { id: 1, name: 'Forteresse Perdue', x: 320, y: 150, type: 'mystery', desc: 'Ruines d\'une forteresse.' },
      { id: 2, name: 'Puits Profond', x: 480, y: 200, type: 'water', desc: 'Puits souterrain.' },
      { id: 3, name: 'Campement Bandits', x: 200, y: 350, type: 'danger', desc: 'Repaire de bandits.' },
      { id: 4, name: 'Trésor Caché', x: 420, y: 380, type: 'loot', desc: 'Trésor enterré.' },
      { id: 5, name: 'Auberge du Désert', x: 550, y: 280, type: 'trade', desc: 'Auberge routière.' },
      { id: 6, name: 'Passage Secret', x: 100, y: 450, type: 'passage', desc: 'Sortie vers le niveau 2.' },
      { id: 7, name: 'Falaise de Pierre', x: 600, y: 100, type: 'danger', desc: 'Falaise vertigineuse.' },
      { id: 8, name: 'Oasis Cachée', x: 280, y: 500, type: 'water', desc: 'Oasis cachée.' },
      { id: 9, name: 'Mine d\'Or', x: 420, y: 480, type: 'resource', desc: 'Mine d\'or.' }
    ],
    connections: [
      [0, 1], [0, 3], [0, 6],
      [1, 2], [1, 5], [1, 7],
      [2, 4], [2, 5],
      [3, 8], [3, 6], [3, 4],
      [4, 9], [4, 5],
      [5, 7],
      [6, 8],
      [8, 9],
      [9, 4]
    ]
  }
};
