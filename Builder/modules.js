// =============================================
// modules.js
// =============================================

export const MODULE_DEFS = [
  // ⚡ PROPULSION
  { id:'motor_basic', cat:'⚡ PROPULSION', name:'Moteur Diesel', icon:'🔧', color:'#ff6b1a', gridW:1, gridH:1, isBase:true,
    stats:{ fuel:+5, speed:+20 },
    bonus:['Vitesse +20km/h'], malus:['Fuel +5L/j'], desc:'Le bon vieux diesel cracheur. Fiable. Bruyant.' },
  { id:'turbo', cat:'⚡ PROPULSION', name:'Turbo Compresseur', icon:'💨', color:'#ff8c00', gridW:1, gridH:1,
    stats:{ speed:+30, fuel:+8, stability:-5 },
    bonus:['Vitesse +30km/h'], malus:['Fuel +8L/j','Stab. -5%'], desc:'Plus vite. Moins stable. Parfait.' },
  { id:'solar', cat:'⚡ PROPULSION', name:'Panneau Solaire', icon:'☀️', color:'#ffd700', gridW:2, gridH:1,
    stats:{ fuel:-3 },
    bonus:['Fuel -3L/j'], malus:[], desc:'Écolo et inutile la nuit. Mais bon.' },

  // 🛡 DÉFENSE
  { id:'armor_light', cat:'🛡 DÉFENSE', name:'Blindage Léger', icon:'🛡', color:'#888888', gridW:1, gridH:1,
    stats:{ hp:+30, speed:-5 },
    bonus:['HP +30'], malus:['Vitesse -5km/h'], desc:'Un peu de tôle. Un peu de tranquillité.' },
  { id:'armor_heavy', cat:'🛡 DÉFENSE', name:'Blindage Lourd', icon:'⚙', color:'#555555', gridW:1, gridH:1,
    stats:{ hp:+80, speed:-15, stability:-10 },
    bonus:['HP +80'], malus:['Vitesse -15km/h','Stab. -10%'], desc:'Fort. Lent. Rassurant quand même.' },
  { id:'barrier', cat:'🛡 DÉFENSE', name:'Barrière Frontale', icon:'🔩', color:'#aaaaaa', gridW:2, gridH:1,
    stats:{ hp:+50, stability:+5 },
    bonus:['HP +50','Stab. +5%'], malus:[], desc:'Stop les raiders. Parfois.' },

  // 📦 CARGO
  { id:'cargo_basic', cat:'📦 CARGO', name:'Soute Basique', icon:'📦', color:'#4a8aff', gridW:1, gridH:1, isBase:true,
    stats:{ cargo:+30 },
    bonus:['Cargo +30'], malus:[], desc:'Une caisse. Pas glamour. Efficace.' },
  { id:'cargo_large', cat:'📦 CARGO', name:'Grande Soute', icon:'🗃', color:'#2255cc', gridW:2, gridH:1,
    stats:{ cargo:+80, speed:-5 },
    bonus:['Cargo +80'], malus:['Vitesse -5km/h'], desc:'Beaucoup de place. Beaucoup de convoitises.' },
  { id:'cargo_cool', cat:'📦 CARGO', name:'Soute Réfrigérée', icon:'❄️', color:'#88ddff', gridW:1, gridH:1,
    stats:{ cargo:+20, fuel:+4, moral:+10 },
    bonus:['Cargo +20','Moral +10'], malus:['Fuel +4L/j'], desc:'Pour les médicaments. Ou la bière. Les deux.' },

  // 🏠 HABITAT
  { id:'hab_solo', cat:'🏠 HABITAT', name:'Cabine Solo', icon:'🛏', color:'#c04aff', gridW:1, gridH:1,
    stats:{ crew:+1, moral:+5 },
    bonus:['Équipage +1','Moral +5'], malus:[], desc:'Un lit. Une lampe. Un cauchemar récurrent.' },
  { id:'hab_duo', cat:'🏠 HABITAT', name:'Quartier Duo', icon:'🏠', color:'#8a3aff', gridW:1, gridH:1,
    stats:{ crew:+2, moral:+8, fuel:+2 },
    bonus:['Équipage +2','Moral +8'], malus:['Fuel +2L/j'], desc:'Deux lits superposés. Ambiance sardines.' },
  { id:'hab_commune', cat:'🏠 HABITAT', name:'Dortoir Communal', icon:'🏘', color:'#6a1aff', gridW:2, gridH:2,
    stats:{ crew:+6, moral:+15, fuel:+6 },
    bonus:['Équipage +6','Moral +15'], malus:['Fuel +6L/j'], desc:'Chaleureux. Trop. Surtout en été.' },

  // 🔬 SUPPORT
  { id:'workshop', cat:'🔬 SUPPORT', name:'Atelier Mécano', icon:'🔨', color:'#4aff8a', gridW:2, gridH:1,
    stats:{ hp:+20, fuel:+3, moral:+10 },
    bonus:['HP +20 (réparations)','Moral +10'], malus:['Fuel +3L/j'], desc:'Une bonne équipe répare n\'importe quoi.' },
  { id:'watchtower', cat:'🔬 SUPPORT', name:'Tour de Guet', icon:'👁', color:'#4affff', gridW:1, gridH:2,
    stats:{ stability:+10, moral:+5 },
    bonus:['Stab. +10%','Moral +5'], malus:[], desc:'Voir loin. Mourir en premier.' },
];
