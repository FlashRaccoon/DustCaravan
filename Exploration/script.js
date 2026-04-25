// ========================================
// CONSTANTES & CONFIGURATION
// ========================================

const CONFIG = {
    GRID_SIZE: 20,
    CELL_SIZE: 40,
    MAX_MOVES_PER_TURN: 5,
    RADAR_RANGE: 4,
    MAX_FOG_DISTANCE: 6,
    GAME_TICK: 100
};

const TERRAIN_TYPES = {
    ROUTE: { name: 'Route', cost: 1, blocked: false, color: '#3a3a3a', symbolColor: '#888' },
    PLAINS: { name: 'Plaines', cost: 1, blocked: false, color: '#2d5c2d', symbolColor: '#66bb66' },
    FOREST: { name: 'Forêt', cost: 2, blocked: false, color: '#1a3a1a', symbolColor: '#336633' },
    MOUNTAIN: { name: 'Montagne', cost: 3, blocked: false, color: '#5a5a4a', symbolColor: '#888877' },
    MARSH: { name: 'Marais', cost: 3, blocked: false, color: '#2d4d4d', symbolColor: '#446666' },
    RUIN: { name: 'Ruine', cost: 1, blocked: false, color: '#664d33', symbolColor: '#aa8844' },
    CITY: { name: 'Ville', cost: 1, blocked: false, color: '#4d6666', symbolColor: '#88aa88' },
    WATER: { name: 'Eau', cost: 999, blocked: true, color: '#1a3a6e', symbolColor: '#4477bb' },
    ROCK: { name: 'Rocher', cost: 999, blocked: true, color: '#4a4a4a', symbolColor: '#555' }
};

const DIRECTIONS = {
    n: { x: 0, y: -1, name: 'N', symbol: '↑' },
    ne: { x: 1, y: -1, name: 'NE', symbol: '↗' },
    e: { x: 1, y: 0, name: 'E', symbol: '→' },
    se: { x: 1, y: 1, name: 'SE', symbol: '↘' },
    s: { x: 0, y: 1, name: 'S', symbol: '↓' },
    sw: { x: -1, y: 1, name: 'SW', symbol: '↙' },
    w: { x: -1, y: 0, name: 'W', symbol: '←' },
    nw: { x: -1, y: -1, name: 'NW', symbol: '↖' }
};

// ========================================
// CAMERA & ZOOM
// ========================================

const camera = {
    x: 0,
    y: 0,
    zoom: 1,
    minZoom: 0.5,
    maxZoom: 4,
    isDragging: false,
    dragStartX: 0,
    dragStartY: 0,
    dragStartCamX: 0,
    dragStartCamY: 0
};

// ========================================
// GAME STATE
// ========================================

const gameState = {
    wagon: { 
        x: 10, 
        y: 10, 
        targetX: 10,
        targetY: 10,
        health: 250, 
        maxHealth: 250, 
        fuel: 100, 
        maxFuel: 100,
        moveProgress: 0  // 0 à 1 pour l'animation
    },
    crew: [
        { id: 0, name: 'Ingénieur', alive: true },
        { id: 1, name: 'Éclaireur', alive: true }
    ],
    resources: { pieces: 50, electronics: 5, food: 10 },
    turn: 1,
    movesLeft: CONFIG.MAX_MOVES_PER_TURN,
    isPlayerTurn: true,
    terrain: {},
    obstacles: [],
    items: [],
    enemies: [],
    discovered: {},
    fogOfWar: {},
    events: [],
    selectedPath: [],
    mousePos: { x: 0, y: 0 }
};


// ========================================
// MAP GENERATION
// ========================================

function generateMap() {
    // 1. Générer une grille de base (chunks) pour des zones cohérentes
    const chunkSize = 4; // Chaque chunk = 4x4 cells
    const baseGridSize = Math.ceil(CONFIG.GRID_SIZE / chunkSize);
    const baseTerrains = {};
    
    // Générer les terrains de base pour chaque chunk
    for (let bx = 0; bx < baseGridSize; bx++) {
        for (let by = 0; by < baseGridSize; by++) {
            const key = `${bx},${by}`;
            const rand = Math.random();
            let terrain;
            
            if (rand < 0.4) terrain = TERRAIN_TYPES.PLAINS;
            else if (rand < 0.6) terrain = TERRAIN_TYPES.FOREST;
            else if (rand < 0.75) terrain = TERRAIN_TYPES.MOUNTAIN;
            else if (rand < 0.85) terrain = TERRAIN_TYPES.MARSH;
            else if (rand < 0.92) terrain = TERRAIN_TYPES.WATER;
            else terrain = TERRAIN_TYPES.RUIN;
            
            baseTerrains[key] = terrain;
        }
    }
    
    // 2. Appliquer à la grille complète avec variations locales
    for (let x = 0; x < CONFIG.GRID_SIZE; x++) {
        for (let y = 0; y < CONFIG.GRID_SIZE; y++) {
            const key = `${x},${y}`;
            
            // Déterminer le chunk de base
            const bx = Math.floor(x / chunkSize);
            const by = Math.floor(y / chunkSize);
            const baseKey = `${bx},${by}`;
            
            let terrain = baseTerrains[baseKey];
            
            // 25% de chance de variation locale
            if (Math.random() < 0.25) {
                const rand = Math.random();
                if (rand < 0.5) terrain = TERRAIN_TYPES.PLAINS;
                else if (rand < 0.75) terrain = TERRAIN_TYPES.FOREST;
                else terrain = TERRAIN_TYPES.MOUNTAIN;
            }
            
            gameState.terrain[key] = terrain;
            gameState.discovered[key] = false;
            gameState.fogOfWar[key] = true;
        }
    }

    // Random obstacles
    for (let i = 0; i < 15; i++) {
        let x, y, validSpot = false;
        while (!validSpot) {
            x = Math.floor(Math.random() * CONFIG.GRID_SIZE);
            y = Math.floor(Math.random() * CONFIG.GRID_SIZE);
            validSpot = !(x === 10 && y === 10) && !isPositionBlocked(x, y);
        }
        gameState.obstacles.push({
            x, y,
            type: Math.random() < 0.6 ? 'ROCK' : 'DEBRIS',
            blocked: true
        });
    }

    // Random items
    for (let x = 0; x < CONFIG.GRID_SIZE; x++) {
        for (let y = 0; y < CONFIG.GRID_SIZE; y++) {
            if (Math.random() < 0.08 && !(x === 10 && y === 10)) {
                const itemRand = Math.random();
                let item;

                if (itemRand < 0.4) {
                    item = { x, y, type: 'pieces', qty: Math.floor(Math.random() * 8) + 3 };
                } else if (itemRand < 0.7) {
                    item = { x, y, type: 'fuel', qty: Math.floor(Math.random() * 8) + 3 };
                } else {
                    item = { x, y, type: 'electronics', qty: Math.floor(Math.random() * 3) + 1 };
                }

                gameState.items.push(item);
            }

            // Random enemies
            if (Math.random() < 0.03 && !(x === 10 && y === 10)) {
                gameState.enemies.push({
                    x, y,
                    type: 'SCOUT',
                    health: 100,
                    maxHealth: 100
                });
            }
        }
    }

    revealFogOfWar(gameState.wagon.x, gameState.wagon.y, CONFIG.RADAR_RANGE);
}


function revealFogOfWar(centerX, centerY, range) {
    // D'abord, marquer tous les découverts comme foggés
    for (let x = 0; x < CONFIG.GRID_SIZE; x++) {
        for (let y = 0; y < CONFIG.GRID_SIZE; y++) {
            const key = `${x},${y}`;
            
            if (gameState.discovered[key]) {
                gameState.fogOfWar[key] = true;
            }
        }
    }
    
    // Ensuite, révéler le rayon actuel (défoggé)
    for (let x = centerX - range; x <= centerX + range; x++) {
        for (let y = centerY - range; y <= centerY + range; y++) {
            if (x >= 0 && x < CONFIG.GRID_SIZE && y >= 0 && y < CONFIG.GRID_SIZE) {
                const key = `${x},${y}`;
                const dist = Math.sqrt((x - centerX) ** 2 + (y - centerY) ** 2);
                
                if (dist <= range) {
                    gameState.discovered[key] = true;
                    gameState.fogOfWar[key] = false;
                }
            }
        }
    }
}

// ========================================
// MOVEMENT & PATHFINDING
// ========================================

function isPositionBlocked(x, y) {
    return gameState.obstacles.some(obs => obs.x === x && obs.y === y && obs.blocked);
}

function canMoveToAdjacent(fromX, fromY, toX, toY) {
    const dx = Math.abs(toX - fromX);
    const dy = Math.abs(toY - fromY);
    
    if (dx > 1 || dy > 1) return false;
    if (dx === 0 && dy === 0) return false;

    const terrain = gameState.terrain[`${toX},${toY}`];
    if (!terrain || terrain.blocked) return false;
    if (isPositionBlocked(toX, toY)) return false;

    if (terrain.cost > gameState.movesLeft) return false;

    return true;
}

function getAdjacentMovementCells() {
    const adjacent = [];

    for (const dir of Object.values(DIRECTIONS)) {
        const nx = gameState.wagon.x + dir.x;
        const ny = gameState.wagon.y + dir.y;

        if (nx < 0 || nx >= CONFIG.GRID_SIZE || ny < 0 || ny >= CONFIG.GRID_SIZE) continue;

        if (canMoveToAdjacent(gameState.wagon.x, gameState.wagon.y, nx, ny)) {
            const terrain = gameState.terrain[`${nx},${ny}`];
            adjacent.push({ x: nx, y: ny, cost: terrain.cost });
        }
    }

    return adjacent;
}

function moveWagon(x, y) {
    if (!canMoveToAdjacent(gameState.wagon.x, gameState.wagon.y, x, y)) {
        addEvent('❌ Mouvement invalide (non adjacent)', 'danger');
        return false;
    }

    const terrain = gameState.terrain[`${x},${y}`];
    gameState.movesLeft -= terrain.cost;
    
    // ✅ Définir la cible au lieu de bouger directement
    gameState.wagon.targetX = x;
    gameState.wagon.targetY = y;
    gameState.wagon.moveProgress = 0;

    // Révéler le FOW depuis la nouvelle position
    revealFogOfWar(x, y, CONFIG.RADAR_RANGE);

    // Collecter items
    gameState.items = gameState.items.filter(item => {
        if (item.x === x && item.y === y) {
            gameState.resources[item.type] += item.qty;
            addEvent(`📦 +${item.qty} ${item.type}`, 'success');
            return false;
        }
        return true;
    });

    addEvent(`🚂 Déplacé en (${x}, ${y}) - ${terrain.name} [${terrain.cost} PM]`, 'info');
    updateUI();

    return true;
}


function endPlayerTurn() {
    if (!gameState.isPlayerTurn) return;

    gameState.isPlayerTurn = false;
    addEvent('--- FIN DU TOUR JOUEUR ---', 'warning');

    setTimeout(enemyTurn, 300);
}

function enemyTurn() {
    gameState.enemies.forEach(enemy => {
        const dist = Math.abs(enemy.x - gameState.wagon.x) + Math.abs(enemy.y - gameState.wagon.y);

        if (dist <= 3) {
            const damage = Math.floor(Math.random() * 20) + 10;
            gameState.wagon.health -= damage;
            addEvent(`⚔ Ennemi attaque! -${damage} PV`, 'danger');
        } else if (Math.random() < 0.3) {
            if (Math.random() < 0.5) {
                enemy.x += Math.sign(gameState.wagon.x - enemy.x);
            } else {
                enemy.y += Math.sign(gameState.wagon.y - enemy.y);
            }
        }
    });

    gameState.turn++;
    gameState.movesLeft = CONFIG.MAX_MOVES_PER_TURN;
    gameState.isPlayerTurn = true;
    addEvent(`--- TOUR ${gameState.turn} ---`, 'warning');

    updateUI();
}

// ========================================
// UI & EVENTS
// ========================================

function addEvent(text, type = 'info') {
    gameState.events.unshift({ text, type });
    if (gameState.events.length > 20) gameState.events.pop();

    const eventLog = document.getElementById('event-log');
    const item = document.createElement('div');
    item.className = `event-item ${type}`;
    item.textContent = text;
    eventLog.insertBefore(item, eventLog.firstChild);
}

function updateUI() {
    const healthPercent = (gameState.wagon.health / gameState.wagon.maxHealth) * 100;
    document.getElementById('healthBar').style.width = healthPercent + '%';
    document.getElementById('healthText').textContent = `${Math.max(0, gameState.wagon.health)}/${gameState.wagon.maxHealth}`;

    const fuelPercent = (gameState.wagon.fuel / gameState.wagon.maxFuel) * 100;
    document.getElementById('fuelBar').style.width = fuelPercent + '%';
    document.getElementById('fuelText').textContent = `${gameState.wagon.fuel}/${gameState.wagon.maxFuel}`;

    const movesPercent = (gameState.movesLeft / CONFIG.MAX_MOVES_PER_TURN) * 100;
    document.getElementById('movesBar').style.width = movesPercent + '%';
    document.getElementById('movesText').textContent = `${gameState.movesLeft}/${CONFIG.MAX_MOVES_PER_TURN}`;

    document.getElementById('posText').textContent = `POS: (${gameState.wagon.x}, ${gameState.wagon.y})`;
    const terrainKey = `${gameState.wagon.x},${gameState.wagon.y}`;
    const terrain = gameState.terrain[terrainKey];
    document.getElementById('terrainText').textContent = `TERRAIN: ${terrain ? terrain.name : 'Unknown'}`;

    document.getElementById('piecesCount').textContent = gameState.resources.pieces;
    document.getElementById('electronicsCount').textContent = gameState.resources.electronics;
    document.getElementById('foodCount').textContent = gameState.resources.food;

    document.getElementById('turnCounter').textContent = `Tour: ${gameState.turn}`;
    document.getElementById('moveCounter').textContent = `Mouvements: ${gameState.movesLeft}/${CONFIG.MAX_MOVES_PER_TURN}`;

    const endTurnBtn = document.getElementById('endTurnBtn');
    endTurnBtn.disabled = !gameState.isPlayerTurn;

    const stabilityAlert = document.getElementById('stability-alert');
    if (gameState.wagon.health < 50) {
        stabilityAlert.classList.add('show');
    } else {
        stabilityAlert.classList.remove('show');
    }
}

// ========================================
// RENDERING (AVEC ZOOM & PAN)
// ========================================

function render() {
    const canvas = document.getElementById('mapCanvas');

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const ctx = canvas.getContext('2d');
    const gridSize = CONFIG.GRID_SIZE * 40;
    const scale = Math.min(canvas.width, canvas.height) / gridSize;
    
    // Appliquer la transformation (zoom + pan)
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.scale(camera.zoom * scale, camera.zoom * scale);
    ctx.translate(camera.x / (camera.zoom * scale), camera.y / (camera.zoom * scale));

    const cellSize = 40;

    // Background
    ctx.fillStyle = '#0a0a0f';
    ctx.fillRect(-gridSize / 2, -gridSize / 2, gridSize, gridSize);

    // ========================================
    // DESSINER LES TERRAINS + FOW
    // ========================================
    for (let x = 0; x < CONFIG.GRID_SIZE; x++) {
        for (let y = 0; y < CONFIG.GRID_SIZE; y++) {
            const key = `${x},${y}`;
            const terrain = gameState.terrain[key];
            const isDiscovered = gameState.discovered[key];
            const isFogged = gameState.fogOfWar[key];

            const cellX = x * cellSize - gridSize / 2;
            const cellY = y * cellSize - gridSize / 2;

            if (!isDiscovered) {
                // Pas découvert = noir complet
                ctx.fillStyle = '#0a0a0f';
                ctx.fillRect(cellX, cellY, cellSize, cellSize);
                
                // ✅ GRILLE UNIQUEMENT SUR LES ZONES NON DÉCOUVERTES
                ctx.strokeStyle = '#1a1a1a';
                ctx.lineWidth = 0.5;
                ctx.strokeRect(cellX, cellY, cellSize, cellSize);
            } else if (isDiscovered && isFogged) {
                // Découvert MAIS hors du rayon FOW = grisé semi-transparent
                ctx.fillStyle = terrain.color;
                ctx.fillRect(cellX, cellY, cellSize, cellSize);
                
                ctx.fillStyle = 'rgba(128, 128, 128, 0.5)';
                ctx.fillRect(cellX, cellY, cellSize, cellSize);
            } else {
                // Visible (découvert ET dans le rayon) = couleur normale
                ctx.fillStyle = terrain.color;
                ctx.fillRect(cellX, cellY, cellSize, cellSize);
            }

            // Draw symbols (seulement si visible)
            if (!isFogged && cellSize > 15) {
                ctx.fillStyle = terrain.symbolColor;
                ctx.font = `bold ${Math.floor(cellSize * 0.4)}px monospace`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';

                let symbol = '';
                if (terrain.name === 'Forêt') symbol = '🌲';
                else if (terrain.name === 'Montagne') symbol = '▲';
                else if (terrain.name === 'Eau') symbol = '~';
                else if (terrain.name === 'Ville') symbol = '#';

                ctx.fillText(symbol, (x + 0.5) * cellSize - gridSize / 2, (y + 0.5) * cellSize - gridSize / 2);
            }
        }
    }

    // Draw adjacent movement options
    if (gameState.isPlayerTurn) {
        const adjacent = getAdjacentMovementCells();
        adjacent.forEach(cell => {
            ctx.fillStyle = 'rgba(74, 138, 255, 0.3)';
            ctx.fillRect(cell.x * cellSize - gridSize / 2, cell.y * cellSize - gridSize / 2, cellSize, cellSize);
            
            ctx.strokeStyle = 'rgba(74, 138, 255, 0.8)';
            ctx.lineWidth = 2;
            ctx.strokeRect(cell.x * cellSize - gridSize / 2, cell.y * cellSize - gridSize / 2, cellSize, cellSize);
            
            if (cellSize > 20) {
                ctx.fillStyle = 'rgba(74, 138, 255, 0.9)';
                ctx.font = `bold ${Math.floor(cellSize * 0.3)}px monospace`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'bottom';
                ctx.fillText(`${cell.cost}`, (cell.x + 0.5) * cellSize - gridSize / 2, (cell.y + 0.85) * cellSize - gridSize / 2);
            }
        });
    }

    // Draw obstacles
    gameState.obstacles.forEach(obs => {
        const isFogged = gameState.fogOfWar[`${obs.x},${obs.y}`];

        if (!isFogged) {
            ctx.fillStyle = '#5a4a3a';
            ctx.fillRect(obs.x * cellSize + 2 - gridSize / 2, obs.y * cellSize + 2 - gridSize / 2, cellSize - 4, cellSize - 4);

            ctx.strokeStyle = '#8a6a5a';
            ctx.lineWidth = 1;
            ctx.strokeRect(obs.x * cellSize + 2 - gridSize / 2, obs.y * cellSize + 2 - gridSize / 2, cellSize - 4, cellSize - 4);

            if (cellSize > 10) {
                ctx.fillStyle = '#8a6a5a';
                ctx.font = `bold ${Math.floor(cellSize * 0.5)}px monospace`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(obs.type === 'ROCK' ? '●' : '■', (obs.x + 0.5) * cellSize - gridSize / 2, (obs.y + 0.5) * cellSize - gridSize / 2);
            }
        }
    });

    // Draw items
    gameState.items.forEach(item => {
        const isFogged = gameState.fogOfWar[`${item.x},${item.y}`];
        if (!isFogged) {
            ctx.fillStyle = item.type === 'pieces' ? '#ffaa00' : (item.type === 'fuel' ? '#ff6b6b' : '#4a8aff');
            ctx.beginPath();
            ctx.arc((item.x + 0.5) * cellSize - gridSize / 2, (item.y + 0.5) * cellSize - gridSize / 2, Math.max(2, cellSize * 0.15), 0, Math.PI * 2);
            ctx.fill();
        }
    });

    // Draw enemies
    gameState.enemies.forEach(enemy => {
        const isFogged = gameState.fogOfWar[`${enemy.x},${enemy.y}`];
        if (!isFogged) {
            ctx.fillStyle = '#ff4a4a';
            ctx.beginPath();
            ctx.arc((enemy.x + 0.5) * cellSize - gridSize / 2, (enemy.y + 0.5) * cellSize - gridSize / 2, Math.max(2, cellSize * 0.2), 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = '#ff4a4a';
            ctx.lineWidth = 0.5;
            ctx.beginPath();
            ctx.arc((enemy.x + 0.5) * cellSize - gridSize / 2, (enemy.y + 0.5) * cellSize - gridSize / 2, Math.max(3, cellSize * 0.25), 0, Math.PI * 2);
            ctx.stroke();
        }
    });

    // Draw wagon
    const displayX = gameState.wagon.x + (gameState.wagon.targetX - gameState.wagon.x) * gameState.wagon.moveProgress;
    const displayY = gameState.wagon.y + (gameState.wagon.targetY - gameState.wagon.y) * gameState.wagon.moveProgress;
    
    ctx.fillStyle = '#ff6b1a';
    ctx.shadowColor = 'rgba(255, 107, 26, 0.8)';
    ctx.shadowBlur = 12;
    ctx.fillRect(
        displayX * cellSize + cellSize * 0.1 - gridSize / 2,
        displayY * cellSize + cellSize * 0.1 - gridSize / 2,
        cellSize * 0.8,
        cellSize * 0.8
    );
    ctx.shadowBlur = 0;

    ctx.strokeStyle = '#ffaa00';
    ctx.lineWidth = 1;
    ctx.strokeRect(
        displayX * cellSize + cellSize * 0.1 - gridSize / 2,
        displayY * cellSize + cellSize * 0.1 - gridSize / 2,
        cellSize * 0.8,
        cellSize * 0.8
    );
	
	    // ✅ OMBRE DU WAGON (AVANT restore)
    drawWagonShadow(canvas, ctx);

    // ✅ RESTAURER AVANT DE DESSINER L'HUD
    ctx.restore();

    // Draw HUD (non affecté par zoom/pan)
    drawHUD(canvas, ctx);
}



// ========================================
// LÉGENDE (HUD) - SANS TRANSFORMATION
// ========================================

function drawLegend(canvas, ctx) {
    const legendX = 20;
    const legendY = 20;
    const itemHeight = 25;
    const itemSpacing = 5;
    
    // Calculer la hauteur totale
    const terrains = [
        { symbol: '🌲', name: 'Forêt', color: '#1a3a1a' },
        { symbol: '▲', name: 'Montagne', color: '#5a5a4a' },
        { symbol: '~', name: 'Eau', color: '#1a3a6e' },
        { symbol: '█', name: 'Plaines', color: '#2d5c2d' },
        { symbol: '≈', name: 'Marais', color: '#2d4d4d' },
        { symbol: '#', name: 'Ruine', color: '#664d33' }
    ];
    
    const items = [
        { symbol: '●', name: 'Pièces', color: '#ffaa00' },
        { symbol: '◆', name: 'Carburant', color: '#ff6b6b' },
        { symbol: '■', name: 'Électronique', color: '#4a8aff' }
    ];
    
    const legendHeight = 
        30 +                           // Titre TERRAINS
        (terrains.length * itemHeight) + itemSpacing +
        30 +                           // Titre OBJETS
        (items.length * itemHeight) + itemSpacing +
        30 +                           // Titre ENTITÉS
        (2 * itemHeight) +
        20;                            // Padding bottom
    
    const legendWidth = 280;
    
    // Fond semi-transparent
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(legendX - 10, legendY - 10, legendWidth, legendHeight);
    
    // Bordure
    ctx.strokeStyle = '#ffaa00';
    ctx.lineWidth = 2;
    ctx.strokeRect(legendX - 10, legendY - 10, legendWidth, legendHeight);
    
    // Titre
    ctx.fillStyle = '#ffaa00';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('LÉGENDE', legendX, legendY);
    
    let currentY = legendY + 30;
    
    // Terrains
    ctx.fillStyle = '#cccccc';
    ctx.font = 'bold 12px Arial';
    ctx.fillText('TERRAINS', legendX, currentY);
    currentY += itemHeight + itemSpacing;
    
    terrains.forEach(terrain => {
        // Couleur terrain
        ctx.fillStyle = terrain.color;
        ctx.fillRect(legendX, currentY, 20, 15);
        
        // Bordure
        ctx.strokeStyle = '#2a2a2a';
        ctx.lineWidth = 0.5;
        ctx.strokeRect(legendX, currentY, 20, 15);
        
        // Nom
        ctx.fillStyle = '#ffffff';
        ctx.font = '11px Arial';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(terrain.symbol + ' ' + terrain.name, legendX + 30, currentY + 7);
        
        currentY += itemHeight;
    });
    
    // Objets
    currentY += itemSpacing;
    ctx.fillStyle = '#cccccc';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('OBJETS', legendX, currentY);
    currentY += itemHeight + itemSpacing;
    
    items.forEach(item => {
        ctx.fillStyle = item.color;
        ctx.font = 'bold 14px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(item.symbol, legendX + 10, currentY + 7);
        
        ctx.fillStyle = '#ffffff';
        ctx.font = '11px Arial';
        ctx.textAlign = 'left';
        ctx.fillText(item.name, legendX + 30, currentY + 7);
        
        currentY += itemHeight;
    });
    
    // Entités
    currentY += itemSpacing;
    ctx.fillStyle = '#cccccc';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('ENTITÉS', legendX, currentY);
    currentY += itemHeight + itemSpacing;
    
    // Wagon
    ctx.fillStyle = '#ff6b1a';
    ctx.fillRect(legendX, currentY, 20, 15);
    ctx.strokeStyle = '#ffaa00';
    ctx.lineWidth = 1;
    ctx.strokeRect(legendX, currentY, 20, 15);
    
    ctx.fillStyle = '#ffffff';
    ctx.font = '11px Arial';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('🚂 Wagon', legendX + 30, currentY + 7);
    currentY += itemHeight;
    
    // Ennemi
    ctx.fillStyle = '#ff4a4a';
    ctx.beginPath();
    ctx.arc(legendX + 10, currentY + 7, 5, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#ffffff';
    ctx.font = '11px Arial';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Ennemi', legendX + 30, currentY + 7);
}


function drawHUD(canvas, ctx) {
    // Zoom level indicator
    ctx.fillStyle = '#ff6b1a';
    ctx.font = '12px monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText(`🔍 ${Math.round(camera.zoom * 100)}%`, canvas.width - 10, 20);
    
    // Controls hint
    ctx.fillStyle = '#8a7a6a';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText('🖱 Drag = Pan | Scroll = Zoom | R = Reset | Space = Follow', 10, canvas.height - 10);

    // ✅ Dessiner la légende EN DERNIER
    drawLegend(canvas, ctx);
}


// ========================================
// MOUSE INTERACTION (AVEC PAN & ZOOM)
// ========================================

const canvas = document.getElementById('mapCanvas');

// ZOOM avec molette
canvas.addEventListener('wheel', (e) => {
    e.preventDefault();

    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    const newZoom = Math.max(camera.minZoom, Math.min(camera.maxZoom, camera.zoom * delta));

    camera.zoom = newZoom;
});

// PAN avec drag
canvas.addEventListener('mousedown', (e) => {
    if (e.button === 2 || e.shiftKey) {
        camera.isDragging = true;
        camera.dragStartX = e.clientX;
        camera.dragStartY = e.clientY;
        camera.dragStartCamX = camera.x;
        camera.dragStartCamY = camera.y;
        e.preventDefault();
    }
});

canvas.addEventListener('mousemove', (e) => {
    if (camera.isDragging) {
        const deltaX = (e.clientX - camera.dragStartX);
        const deltaY = (e.clientY - camera.dragStartY);

        // ✅ INVERSÉ : ajouter au lieu de soustraire
        camera.x = camera.dragStartCamX + deltaX;
        camera.y = camera.dragStartCamY + deltaY;
    }
});


canvas.addEventListener('mouseup', () => {
    camera.isDragging = false;
});

// CLICK pour mouvement
canvas.addEventListener('click', (e) => {
    if (!gameState.isPlayerTurn) return;
    if (e.button !== 0) return;

    const rect = canvas.getBoundingClientRect();
    const gridSize = CONFIG.GRID_SIZE * 40;
    const scale = Math.min(canvas.width, canvas.height) / gridSize;

    let clickX = (e.clientX - rect.left - canvas.width / 2) / (camera.zoom * scale) - camera.x / (camera.zoom * scale) + gridSize / 2;
    let clickY = (e.clientY - rect.top - canvas.height / 2) / (camera.zoom * scale) - camera.y / (camera.zoom * scale) + gridSize / 2;

    const cellSize = 40;
    const x = Math.floor(clickX / cellSize);
    const y = Math.floor(clickY / cellSize);

    if (x < 0 || x >= CONFIG.GRID_SIZE || y < 0 || y >= CONFIG.GRID_SIZE) return;

    moveWagon(x, y);
});

// Bouton droit contexte
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// Touche R = reset zoom/pan
document.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'r') {
        camera.x = 0;
        camera.y = 0;
        camera.zoom = 1;
    }
    // Barre espace = center sur wagon
    if (e.key === ' ') {
        const gridSize = CONFIG.GRID_SIZE * 40;
        camera.x = (gameState.wagon.x - 10) * 40;
        camera.y = (gameState.wagon.y - 10) * 40;
    }
});

// ========================================
// EVENT LISTENERS
// ========================================

document.getElementById('endTurnBtn').addEventListener('click', endPlayerTurn);

// ========================================
// GAME LOOP
// ========================================

function gameLoop() {
    // ✅ Animation du wagon
    if (gameState.wagon.x !== gameState.wagon.targetX || 
        gameState.wagon.y !== gameState.wagon.targetY) {
        gameState.wagon.moveProgress += 0.1;
        if (gameState.wagon.moveProgress >= 1) {
            gameState.wagon.x = gameState.wagon.targetX;
            gameState.wagon.y = gameState.wagon.targetY;
            gameState.wagon.moveProgress = 0;
        }
    }
    
    render();
    updateUI();
    requestAnimationFrame(gameLoop);
}

// ========================================
// OMBRE DU WAGON (TOUR DE 40 CUBES)
// ========================================

function drawWagonShadow(canvas, ctx) {
    const gridSize = CONFIG.GRID_SIZE * 40;
    const cellSize = 40;
    
    // Position du wagon (animée)
    const displayX = gameState.wagon.x + (gameState.wagon.targetX - gameState.wagon.x) * gameState.wagon.moveProgress;
    const displayY = gameState.wagon.y + (gameState.wagon.targetY - gameState.wagon.y) * gameState.wagon.moveProgress;
    
    const wagonScreenX = displayX * cellSize - gridSize / 2 + cellSize * 0.5;
    const wagonScreenY = displayY * cellSize - gridSize / 2 + cellSize * 0.5;
    
    // Soleil au centre de la map en COORDONNEES MONDE
    const sunWorldX = 0;
    const sunWorldY = 0;
    
    // Direction du soleil vers le wagon (normalisée)
    const sunDirX = displayX - sunWorldX;
    const sunDirY = displayY - sunWorldY;
    const sunDist = Math.sqrt(sunDirX * sunDirX + sunDirY * sunDirY);
    const sunNormX = sunDist > 0 ? sunDirX / sunDist : 1;
    const sunNormY = sunDist > 0 ? sunDirY / sunDist : 1;
    
    const cubeSize = cellSize * 0.6;
    const shadowLength = cellSize * 2.5;
    
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    
    // Coins du cube en isométrie
    const topLeft = { x: wagonScreenX - cubeSize / 2, y: wagonScreenY - cubeSize / 4 };
    const topRight = { x: wagonScreenX + cubeSize / 2, y: wagonScreenY - cubeSize / 4 };
    const bottomRight = { x: wagonScreenX + cubeSize / 2, y: wagonScreenY + cubeSize / 4 };
    const bottomLeft = { x: wagonScreenX - cubeSize / 2, y: wagonScreenY + cubeSize / 4 };
    
    // Ombre du bas
    ctx.beginPath();
    ctx.moveTo(bottomLeft.x, bottomLeft.y);
    ctx.lineTo(bottomRight.x, bottomRight.y);
    ctx.lineTo(bottomRight.x + sunNormX * shadowLength, bottomRight.y + sunNormY * shadowLength);
    ctx.lineTo(bottomLeft.x + sunNormX * shadowLength, bottomLeft.y + sunNormY * shadowLength);
    ctx.closePath();
    ctx.fill();
    
    // Ombre du côté droit
    ctx.beginPath();
    ctx.moveTo(topRight.x, topRight.y);
    ctx.lineTo(bottomRight.x, bottomRight.y);
    ctx.lineTo(bottomRight.x + sunNormX * shadowLength, bottomRight.y + sunNormY * shadowLength);
    ctx.lineTo(topRight.x + sunNormX * shadowLength, topRight.y + sunNormY * shadowLength);
    ctx.closePath();
    ctx.fill();
}




// ========================================
// INIT
// ========================================

generateMap();
updateUI();
gameLoop();
