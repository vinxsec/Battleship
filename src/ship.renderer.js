const BOARD_SIZE = 10;

function getVesselSpec(length) {
  if (length >= 5) {
    return { kind: 'carrier', label: 'CARRIER' };
  }
  if (length === 4) {
    return { kind: 'battleship', label: 'BATTLESHIP' };
  }
  if (length === 3) {
    return { kind: 'cruiser', label: 'CRUISER' };
  }
  return { kind: 'destroyer', label: 'DESTROYER' };
}

export function extractVessels(gameboard) {
  const vesselMap = new Map();

  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      const ship = gameboard.getShipAt({ row, col });
      if (!ship) continue;

      if (!vesselMap.has(ship)) {
        vesselMap.set(ship, {
          ship,
          coords: [],
          minRow: row,
          maxRow: row,
          minCol: col,
          maxCol: col,
        });
      }

      const entry = vesselMap.get(ship);
      entry.coords.push({ row, col });
      if (row < entry.minRow) entry.minRow = row;
      if (row > entry.maxRow) entry.maxRow = row;
      if (col < entry.minCol) entry.minCol = col;
      if (col > entry.maxCol) entry.maxCol = col;
    }
  }

  return Array.from(vesselMap.values()).map((entry) => {
    const length = entry.coords.length;
    const isVertical = entry.maxRow > entry.minRow;
    const isSunk = Boolean(
      typeof entry.ship.isSunk === 'function' && entry.ship.isSunk()
    );

    return {
      ship: entry.ship,
      coords: entry.coords,
      row: entry.minRow,
      col: entry.minCol,
      length,
      orientation: isVertical ? 'vertical' : 'horizontal',
      spec: getVesselSpec(length),
      isSunk,
    };
  });
}

function drawWake(ctx, lenPx, beamPx, isSunk) {
  if (isSunk) return;

  ctx.save();
  // Stern is at x = -lenPx * 0.46 after orienting bow toward +x
  const sternX = -lenPx * 0.46;

  ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
  ctx.lineWidth = 1.5;

  ctx.beginPath();
  ctx.moveTo(sternX, -beamPx * 0.18);
  ctx.quadraticCurveTo(sternX - 10, -beamPx * 0.42, sternX - 18, -beamPx * 0.65);
  ctx.moveTo(sternX, beamPx * 0.18);
  ctx.quadraticCurveTo(sternX - 10, beamPx * 0.42, sternX - 18, beamPx * 0.65);
  ctx.stroke();

  ctx.fillStyle = 'rgba(224, 242, 254, 0.35)';
  ctx.beginPath();
  ctx.ellipse(sternX - 4, 0, 5, beamPx * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHullPath(ctx, lenPx, beamPx) {
  const halfL = lenPx * 0.46;
  const halfB = beamPx * 0.44;
  const bowTipX = lenPx * 0.5;
  const sternX = -halfL;
  const shoulderX = halfL * 0.45;

  ctx.beginPath();
  // Start at stern top-right
  ctx.moveTo(sternX, -halfB * 0.86);
  // Top sheer line curving toward bow shoulder
  ctx.bezierCurveTo(
    0,
    -halfB,
    shoulderX * 0.65,
    -halfB * 0.92,
    shoulderX,
    -halfB * 0.68
  );
  // Sharp pointed prow
  ctx.quadraticCurveTo(bowTipX * 0.82, -halfB * 0.28, bowTipX, 0);
  ctx.quadraticCurveTo(bowTipX * 0.82, halfB * 0.28, shoulderX, halfB * 0.68);
  // Bottom sheer line curving back to stern
  ctx.bezierCurveTo(
    shoulderX * 0.65,
    halfB * 0.92,
    0,
    halfB,
    sternX,
    halfB * 0.86
  );
  // Stern transom
  ctx.lineTo(sternX, -halfB * 0.86);
  ctx.closePath();
}

function drawTurret(ctx, x, y, radius, barrelAngle, barrelLength, isSunk) {
  ctx.save();
  ctx.translate(x, y);

  // Twin or single gun barrel
  ctx.save();
  ctx.rotate(barrelAngle);
  ctx.fillStyle = isSunk ? '#292524' : '#cbd5e1';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1;
  ctx.fillRect(0, -1.4, barrelLength, 2.8);
  ctx.strokeRect(0, -1.4, barrelLength, 2.8);
  ctx.restore();

  // Armored turret dome
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fillStyle = isSunk ? '#44403c' : '#94a3b8';
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#0f172a';
  ctx.stroke();

  ctx.restore();
}

function drawVessel(ctx, vessel, cellW, cellH) {
  const { row, col, length, orientation, spec, isSunk } = vessel;

  const spanW = orientation === 'horizontal' ? length * cellW : cellW;
  const spanH = orientation === 'vertical' ? length * cellH : cellH;

  const centerX = col * cellW + spanW / 2;
  const centerY = row * cellH + spanH / 2;

  const lenPx = Math.max(spanW, spanH) - 6;
  const beamPx = Math.min(spanW, spanH) - 8;

  ctx.save();
  ctx.translate(centerX, centerY);

  // Point bow right (+X) for horizontal, or up (-Y -> rotate -90deg) for vertical
  if (orientation === 'vertical') {
    ctx.rotate(-Math.PI / 2);
  }

  drawWake(ctx, lenPx, beamPx, isSunk);

  // Drop shadow on water
  ctx.save();
  ctx.translate(0, 3);
  drawHullPath(ctx, lenPx, beamPx);
  ctx.fillStyle = 'rgba(2, 6, 23, 0.65)';
  ctx.fill();
  ctx.restore();

  // Hull gradient
  drawHullPath(ctx, lenPx, beamPx);
  const hullGrad = ctx.createLinearGradient(0, -beamPx * 0.5, 0, beamPx * 0.5);
  if (isSunk) {
    hullGrad.addColorStop(0, '#292524');
    hullGrad.addColorStop(0.5, '#57534e');
    hullGrad.addColorStop(1, '#1c1917');
  } else {
    hullGrad.addColorStop(0, '#1e293b');
    hullGrad.addColorStop(0.25, '#64748b');
    hullGrad.addColorStop(0.5, '#cbd5e1');
    hullGrad.addColorStop(0.78, '#475569');
    hullGrad.addColorStop(1, '#0f172a');
  }
  ctx.fillStyle = hullGrad;
  ctx.fill();

  ctx.lineWidth = 1.5;
  ctx.strokeStyle = isSunk ? '#ef4444' : 'rgba(241, 245, 249, 0.7)';
  ctx.stroke();

  // Deck details by vessel type
  if (spec.kind === 'carrier') {
    // Flight deck & runway markings
    ctx.fillStyle = isSunk ? '#27272a' : '#334155';
    ctx.fillRect(-lenPx * 0.36, -beamPx * 0.32, lenPx * 0.74, beamPx * 0.64);

    ctx.strokeStyle = isSunk ? '#7f1d1d' : 'rgba(250, 204, 21, 0.75)';
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-lenPx * 0.3, 0);
    ctx.lineTo(lenPx * 0.32, 0);
    ctx.stroke();
    ctx.setLineDash([]);

    // Offset island bridge superstructure
    ctx.fillStyle = isSunk ? '#1c1917' : '#94a3b8';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.2;
    ctx.fillRect(-lenPx * 0.06, -beamPx * 0.42, lenPx * 0.18, beamPx * 0.16);
    ctx.strokeRect(-lenPx * 0.06, -beamPx * 0.42, lenPx * 0.18, beamPx * 0.16);
  } else {
    // Inner deck plating
    ctx.fillStyle = isSunk ? '#292524' : '#475569';
    ctx.fillRect(-lenPx * 0.32, -beamPx * 0.26, lenPx * 0.62, beamPx * 0.52);

    // Command bridge / conning tower
    const bridgeW = Math.max(8, lenPx * 0.16);
    const bridgeH = Math.max(6, beamPx * 0.42);
    ctx.fillStyle = isSunk ? '#1c1917' : '#e2e8f0';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.2;
    ctx.fillRect(-bridgeW * 0.4, -bridgeH / 2, bridgeW, bridgeH);
    ctx.strokeRect(-bridgeW * 0.4, -bridgeH / 2, bridgeW, bridgeH);

    // Forward & aft turrets
    const turretR = Math.max(2.6, Math.min(4.5, beamPx * 0.14));
    const barrelLen = Math.max(5, lenPx * 0.11);
    drawTurret(ctx, lenPx * 0.22, 0, turretR, 0, barrelLen, isSunk);

    if (length >= 3) {
      drawTurret(ctx, -lenPx * 0.26, 0, turretR * 0.9, Math.PI, barrelLen * 0.9, isSunk);
    }
  }

  ctx.restore();
}

function drawHitsAndMisses(ctx, gameboard, cellW, cellH) {
  const hitSet = new Set((gameboard.hits || []).map((c) => `${c.row},${c.col}`));
  const missSet = new Set((gameboard.missedAttacks || []).map((c) => `${c.row},${c.col}`));

  missSet.forEach((key) => {
    const [r, c] = key.split(',').map(Number);
    const cx = (c + 0.5) * cellW;
    const cy = (r + 0.5) * cellH;
    const radius = Math.min(cellW, cellH) * 0.26;

    ctx.save();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.75)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(224, 242, 254, 0.25)';
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  hitSet.forEach((key) => {
    const [r, c] = key.split(',').map(Number);
    const cx = (c + 0.5) * cellW;
    const cy = (r + 0.5) * cellH;
    const radius = Math.min(cellW, cellH) * 0.34;

    ctx.save();
    const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, radius * 1.25);
    grad.addColorStop(0, '#fef08a');
    grad.addColorStop(0.45, '#f97316');
    grad.addColorStop(0.8, '#dc2626');
    grad.addColorStop(1, 'rgba(69, 10, 10, 0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.25, 0, Math.PI * 2);
    ctx.fill();

    // Impact cross
    ctx.strokeStyle = '#fffbeb';
    ctx.lineWidth = 2;
    const d = radius * 0.55;
    ctx.beginPath();
    ctx.moveTo(cx - d, cy - d);
    ctx.lineTo(cx + d, cy + d);
    ctx.moveTo(cx + d, cy - d);
    ctx.lineTo(cx - d, cy + d);
    ctx.stroke();
    ctx.restore();
  });
}

export function renderFleetCanvas(canvas, gameboard, { showShips }) {
  if (!canvas) return;

  const rect = canvas.getBoundingClientRect();
  const width = rect.width || canvas.parentElement?.clientWidth || 340;
  const height = rect.height || canvas.parentElement?.clientHeight || 340;
  const dpr = window.devicePixelRatio || 1;

  if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, width, height);

  const cellW = width / BOARD_SIZE;
  const cellH = height / BOARD_SIZE;

  const vessels = extractVessels(gameboard);
  vessels.forEach((vessel) => {
    if (showShips || vessel.isSunk) {
      drawVessel(ctx, vessel, cellW, cellH);
    }
  });

  drawHitsAndMisses(ctx, gameboard, cellW, cellH);
  ctx.restore();
}