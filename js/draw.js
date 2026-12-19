function makeNails(count, size, padding) {
  let nails = [];
  let center = size / 2;
  let radius = size / 2 - padding;

  for (let i = 0; i < count; i++) {
    let angle = (i / count) * Math.PI * 2 - Math.PI / 2;
    let x = center + Math.cos(angle) * radius;
    let y = center + Math.sin(angle) * radius;
    nails.push({ x: x, y: y });
  }

  return nails;
}

function makePairKey(a, b) {
  if (a < b) {
    return a + "-" + b;
  } else {
    return b + "-" + a;
  }
}

function getNextPin(nowPin, smallNails, leftGrid, recentList, usedPairs) {
  let count = smallNails.length;
  let size = SETTINGS.gridSize;
  let minGap = SETTINGS.minGap;
  let samples = SETTINGS.samplePoints;
  let p1 = smallNails[nowPin];

  let bestPin = -1;
  let bestScore = -1;

  for (let i = 0; i < count; i++) {
    let gap = Math.abs(i - nowPin);
    if (gap > count / 2) {
      gap = count - gap;
    }
    if (gap < minGap) continue;
    if (recentList.indexOf(i) !== -1) continue;

    let key = makePairKey(nowPin, i);
    if (usedPairs[key]) continue;

    let p2 = smallNails[i];
    let dx = p2.x - p1.x;
    let dy = p2.y - p1.y;
    let stepX = dx / samples;
    let stepY = dy / samples;

    let x = p1.x;
    let y = p1.y;
    let sum = 0;

    for (let s = 0; s <= samples; s++) {
      let px = Math.floor(x);
      let py = Math.floor(y);
      if (px >= 0 && px < size && py >= 0 && py < size) {
        sum = sum + leftGrid[py * size + px];
      }
      x = x + stepX;
      y = y + stepY;
    }

    let score = sum / (samples + 1);
    if (score > bestScore) {
      bestScore = score;
      bestPin = i;
    }
  }

  if (bestPin === -1) {
    bestPin = (nowPin + 47) % count;
  }

  return bestPin;
}

function reduceGrid(p1, p2, leftGrid, targetGrid) {
  let size = SETTINGS.gridSize;
  let dx = p2.x - p1.x;
  let dy = p2.y - p1.y;
  let steps = Math.floor(Math.max(Math.abs(dx), Math.abs(dy)));
  if (steps < 1) return;

  let stepX = dx / steps;
  let stepY = dy / steps;
  let x = p1.x;
  let y = p1.y;

  for (let s = 0; s <= steps; s++) {
    let px = Math.floor(x);
    let py = Math.floor(y);
    if (px >= 0 && px < size && py >= 0 && py < size) {
      let idx = py * size + px;
      let drop = 0.065 * (0.2 + 0.8 * targetGrid[idx]);
      leftGrid[idx] = Math.max(0, leftGrid[idx] - drop);
    }
    x = x + stepX;
    y = y + stepY;
  }
}

function drawBoard(ctx, size, theme, bigNails) {
  let center = size / 2;
  let radius = size / 2 - 14;

  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = theme.backColor;
  ctx.fillRect(0, 0, size, size);

  let grad = ctx.createRadialGradient(center, center, radius * 0.15, center, center, radius);
  grad.addColorStop(0, theme.boardBg);
  grad.addColorStop(1, theme.boardInner);

  ctx.save();
  ctx.beginPath();
  ctx.arc(center, center, radius, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = theme.rimColor;
  ctx.stroke();
  ctx.restore();

  drawNails(ctx, theme, bigNails);
}

function drawNails(ctx, theme, bigNails) {
  ctx.fillStyle = theme.nailColor;
  for (let i = 0; i < bigNails.length; i++) {
    ctx.beginPath();
    ctx.arc(bigNails[i].x, bigNails[i].y, 1.85, 0, Math.PI * 2);
    ctx.fill();
  }
}

function getSmallShift(num, seed) {
  let wave = Math.sin((num + 1) * 12.9898 + seed * 78.233) * 43758.5453;
  let part = wave - Math.floor(wave);
  return (part * 2 - 1) * 1.1;
}

function drawLine(pixels, drawnMap, photoData, p1, p2, theme, lineNum) {
  let size = SETTINGS.canvasSize;
  let targetFull = photoData.targetFull;
  let inside = photoData.inside;
  let rgb = photoData.rgb;

  let x1 = p1.x + getSmallShift(lineNum, 1);
  let y1 = p1.y + getSmallShift(lineNum, 2);
  let x2 = p2.x + getSmallShift(lineNum, 3);
  let y2 = p2.y + getSmallShift(lineNum, 4);

  let dx = x2 - x1;
  let dy = y2 - y1;
  let steps = Math.floor(Math.max(Math.abs(dx), Math.abs(dy)));
  if (steps < 2) return;

  let stepX = dx / steps;
  let stepY = dy / steps;
  let r = theme.lineColor[0];
  let g = theme.lineColor[1];
  let b = theme.lineColor[2];
  let colorMode = theme.colorMode;

  let x = x1;
  let y = y1;

  for (let s = 0; s <= steps; s++) {
    let x0 = Math.floor(x);
    let y0 = Math.floor(y);

    if (x0 >= 0 && x0 < size - 1 && y0 >= 0 && y0 < size - 1) {
      let idx = y0 * size + x0;
      if (inside[idx] === 1) {
        let need = targetFull[idx] - drawnMap[idx];
        if (need < 0) need = 0;

        let alpha = SETTINGS.baseAlpha + need * SETTINGS.detailAlpha;
        if (alpha > SETTINGS.maxAlpha) {
          alpha = SETTINGS.maxAlpha;
        }

        let fx = x - x0;
        let fy = y - y0;

        paintPixel(pixels, drawnMap, rgb, idx, alpha * (1 - fx) * (1 - fy), r, g, b, colorMode);
        paintPixel(pixels, drawnMap, rgb, idx + 1, alpha * fx * (1 - fy), r, g, b, colorMode);
        paintPixel(pixels, drawnMap, rgb, idx + size, alpha * (1 - fx) * fy, r, g, b, colorMode);
        paintPixel(pixels, drawnMap, rgb, idx + size + 1, alpha * fx * fy, r, g, b, colorMode);
      }
    }

    x = x + stepX;
    y = y + stepY;
  }
}

function paintPixel(pixels, drawnMap, rgb, idx, alpha, r, g, b, colorMode) {
  if (alpha <= 0.001) return;

  let keep = 1 - alpha;
  let p4 = idx * 4;
  let tr = r;
  let tg = g;
  let tb = b;

  if (colorMode) {
    let p3 = idx * 3;
    tr = rgb[p3];
    tg = rgb[p3 + 1];
    tb = rgb[p3 + 2];
  }

  pixels[p4] = pixels[p4] * keep + tr * alpha;
  pixels[p4 + 1] = pixels[p4 + 1] * keep + tg * alpha;
  pixels[p4 + 2] = pixels[p4 + 2] * keep + tb * alpha;

  let oldVal = drawnMap[idx];
  drawnMap[idx] = oldVal + alpha * (1 - oldVal);
}
