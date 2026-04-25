let canvas = null;
let ctx = null;
let offsetX = 0;
let offsetY = 0;
let zoomLevel = 1;
let currentLevel = 0;
let isDragging = false;
let dragStartX = 0;
let dragStartY = 0;

function resizeCanvas() {
  if (!canvas) {
    canvas = document.getElementById('canvas');
  }
  if (!canvas) return;
  
  const maparea = document.getElementById('maparea');
  canvas.width = maparea.clientWidth;
  canvas.height = maparea.clientHeight;
  drawMap();
}

function drawMap() {
  if (!ctx || !canvas) return;
  
  ctx.fillStyle = '#080705';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const level = levels[currentLevel];
  
  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.scale(zoomLevel, zoomLevel);
  
  // Dessiner les connexions
  ctx.strokeStyle = '#2a2015';
  ctx.lineWidth = 1 / zoomLevel;
  for (let i = 0; i < level.connections.length; i++) {
    const conn = level.connections[i];
    const n1 = level.nodes[conn[0]];
    const n2 = level.nodes[conn[1]];
    ctx.beginPath();
    ctx.moveTo(n1.x, n1.y);
    ctx.lineTo(n2.x, n2.y);
    ctx.stroke();
  }

  // Dessiner les nodes
  for (let i = 0; i < level.nodes.length; i++) {
    const node = level.nodes[i];
    const x = node.x;
    const y = node.y;
    
    const colors = {
      base: '#4ade80',
      water: '#60a5fa',
      trade: '#e8c170',
      resource: '#f97316',
      loot: '#ec4899',
      danger: '#ef4444',
      passage: '#8b5cf6',
      mystery: '#06b6d4'
    };

    ctx.fillStyle = colors[node.type] || '#b4946a';
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, Math.PI * 2);
    ctx.fill();

    // Highlight position actuelle
    if (gameState.position === node.id && currentLevel === gameState.level) {
      ctx.strokeStyle = '#e8c170';
      ctx.lineWidth = 3 / zoomLevel;
      ctx.beginPath();
      ctx.arc(x, y, 18, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Texte du node (ID)
    ctx.fillStyle = '#0a0805';
    ctx.font = 'bold ' + Math.max(8, 10 / zoomLevel) + 'px Courier New';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(node.id, x, y);

    // Nom du node
    ctx.fillStyle = '#b4946a';
    ctx.font = Math.max(7, 9 / zoomLevel) + 'px Courier New';
    ctx.fillText(node.name, x, y + 25);
  }
  
  ctx.restore();
}

function screenToWorld(screenX, screenY) {
  const worldX = (screenX - offsetX) / zoomLevel;
  const worldY = (screenY - offsetY) / zoomLevel;
  return { x: worldX, y: worldY };
}

document.addEventListener('DOMContentLoaded', function() {
  const canvasElement = document.getElementById('canvas');
  
  if (canvasElement) {
    // ZOOM avec la molette
    canvasElement.addEventListener('wheel', function(e) {
      e.preventDefault();
      
      const rect = canvasElement.getBoundingClientRect();
      const screenX = e.clientX - rect.left;
      const screenY = e.clientY - rect.top;
      
      const beforeZoom = screenToWorld(screenX, screenY);
      
      zoomLevel += (e.deltaY > 0 ? -0.1 : 0.1);
      zoomLevel = Math.max(0.5, Math.min(3, zoomLevel));
      
      const afterZoom = screenToWorld(screenX, screenY);
      
      offsetX += (beforeZoom.x - afterZoom.x) * zoomLevel;
      offsetY += (beforeZoom.y - afterZoom.y) * zoomLevel;
      
      drawMap();
    });

    // PAN - Détection de hover
    canvasElement.addEventListener('mousemove', function(e) {
      const level = levels[currentLevel];
      const rect = canvasElement.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      
      const world = screenToWorld(mx, my);
      
      let hoverNode = false;
      for (let i = 0; i < level.nodes.length; i++) {
        const node = level.nodes[i];
        const dist = Math.hypot(world.x - node.x, world.y - node.y);
        if (dist < 20) {
          hoverNode = true;
          break;
        }
      }
      
      if (isDragging) {
        canvasElement.style.cursor = 'grabbing';
      } else {
        canvasElement.style.cursor = hoverNode ? 'pointer' : 'grab';
      }
    });

    // PAN - MouseDown
    canvasElement.addEventListener('mousedown', function(e) {
      if (e.button === 2 || (e.button === 0 && e.altKey)) {
        isDragging = true;
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        e.preventDefault();
      } else if (e.button === 0) {
        const level = levels[currentLevel];
        const rect = canvasElement.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        
        const world = screenToWorld(mx, my);
        
        for (let i = 0; i < level.nodes.length; i++) {
          const node = level.nodes[i];
          const dist = Math.hypot(world.x - node.x, world.y - node.y);
          if (dist < 20) {
            showLocationModal(node);
            return;
          }
        }
      }
    });

    // PAN - MouseMove pendant drag
    document.addEventListener('mousemove', function(e) {
      if (isDragging) {
        offsetX += (e.clientX - dragStartX);
        offsetY += (e.clientY - dragStartY);
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        drawMap();
      }
    });

    // PAN - MouseUp
    document.addEventListener('mouseup', function(e) {
      isDragging = false;
      canvasElement.style.cursor = 'grab';
    });

    canvasElement.addEventListener('contextmenu', function(e) {
      e.preventDefault();
    });
  }
  
  initGame();
});
