function blurPhoto(gray, size) {
  let temp = new Array(size * size);
  let out = new Array(size * size);

  for (let y = 0; y < size; y++) {
    let row = y * size;
    for (let x = 0; x < size; x++) {
      let sum = 0;
      let count = 0;
      let startX = Math.max(0, x - 2);
      let endX = Math.min(size - 1, x + 2);
      for (let k = startX; k <= endX; k++) {
        sum = sum + gray[row + k];
        count = count + 1;
      }
      temp[row + x] = sum / count;
    }
  }

  for (let y = 0; y < size; y++) {
    let startY = Math.max(0, y - 2);
    let endY = Math.min(size - 1, y + 2);
    for (let x = 0; x < size; x++) {
      let sum = 0;
      let count = 0;
      for (let k = startY; k <= endY; k++) {
        sum = sum + temp[k * size + x];
        count = count + 1;
      }
      out[y * size + x] = sum / count;
    }
  }

  return out;
}

function findMinMax(values, inside) {
  let counts = new Array(256).fill(0);
  let total = 0;

  for (let i = 0; i < values.length; i++) {
    if (inside[i] === 0) continue;
    let num = Math.round(values[i]);
    if (num < 0) num = 0;
    if (num > 255) num = 255;
    counts[num] = counts[num] + 1;
    total = total + 1;
  }

  let lowGoal = total * 0.012;
  let highGoal = total * 0.988;
  let sum = 0;
  let low = 0;
  let high = 255;

  for (let b = 0; b < 256; b++) {
    sum = sum + counts[b];
    if (sum >= lowGoal) {
      low = b;
      break;
    }
  }

  sum = 0;
  for (let b = 0; b < 256; b++) {
    sum = sum + counts[b];
    if (sum >= highGoal) {
      high = b;
      break;
    }
  }

  return { low: low, high: high };
}

function makeSmallGrid(fullData, fullSize, smallSize) {
  let grid = new Array(smallSize * smallSize);
  let ratio = fullSize / smallSize;

  for (let y = 0; y < smallSize; y++) {
    let sy = Math.floor((y + 0.5) * ratio);
    if (sy >= fullSize) sy = fullSize - 1;
    for (let x = 0; x < smallSize; x++) {
      let sx = Math.floor((x + 0.5) * ratio);
      if (sx >= fullSize) sx = fullSize - 1;
      grid[y * smallSize + x] = fullData[sy * fullSize + sx];
    }
  }

  return grid;
}

function preparePhoto(img, theme) {
  let size = SETTINGS.canvasSize;
  let gridSize = SETTINGS.gridSize;
  let center = size / 2;
  let maxR = size / 2 - SETTINGS.padding;

  let tempCanvas = document.createElement("canvas");
  tempCanvas.width = size;
  tempCanvas.height = size;
  let ctx = tempCanvas.getContext("2d");

  let w = img.naturalWidth || img.width;
  let h = img.naturalHeight || img.height;
  let side = Math.min(w, h);
  let startX = (w - side) / 2;
  let startY = (h - side) / 2;
  if (h > w) {
    startY = (h - side) * 0.25;
  }

  if (theme.darkBoard) {
    ctx.fillStyle = "#000000";
  } else {
    ctx.fillStyle = "#ffffff";
  }
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(img, startX, startY, side, side, 0, 0, size, size);

  let pixels = ctx.getImageData(0, 0, size, size).data;
  let totalPixels = size * size;
  let gray = new Array(totalPixels);
  let inside = new Array(totalPixels);
  let rgb = new Array(totalPixels * 3);
  let maxRSq = maxR * maxR;

  for (let y = 0; y < size; y++) {
    let dy = y - center;
    for (let x = 0; x < size; x++) {
      let i = y * size + x;
      let p4 = i * 4;
      let p3 = i * 3;
      let r = pixels[p4];
      let g = pixels[p4 + 1];
      let b = pixels[p4 + 2];

      rgb[p3] = r;
      rgb[p3 + 1] = g;
      rgb[p3 + 2] = b;
      gray[i] = 0.299 * r + 0.587 * g + 0.114 * b;

      let dx = x - center;
      if (dx * dx + dy * dy <= maxRSq) {
        inside[i] = 1;
      } else {
        inside[i] = 0;
      }
    }
  }

  let blurred = blurPhoto(gray, size);
  let sharp = new Array(totalPixels);
  for (let i = 0; i < totalPixels; i++) {
    let val = gray[i] + 0.85 * (gray[i] - blurred[i]);
    if (val < 0) val = 0;
    if (val > 255) val = 255;
    sharp[i] = val;
  }

  let range = findMinMax(sharp, inside);
  let diff = Math.max(20, range.high - range.low);
  let targetFull = new Array(totalPixels);

  for (let i = 0; i < totalPixels; i++) {
    if (inside[i] === 0) {
      targetFull[i] = 0;
      continue;
    }

    if (theme.colorMode) {
      let p3 = i * 3;
      let dr = (246 - rgb[p3]) / 255;
      let dg = (242 - rgb[p3 + 1]) / 255;
      let db = (234 - rgb[p3 + 2]) / 255;
      let dist = Math.sqrt((dr * dr + dg * dg + db * db) / 3);
      let val = Math.pow(dist * 1.18, 0.88);
      if (val > 1) val = 1;
      targetFull[i] = val;
    } else {
      let norm = (sharp[i] - range.low) / diff;
      if (norm < 0) norm = 0;
      if (norm > 1) norm = 1;
      let level = 1 - norm;
      if (theme.darkBoard) {
        level = norm;
      }
      targetFull[i] = Math.pow(level, 1.06);
    }
  }

  let targetGrid = makeSmallGrid(targetFull, size, gridSize);

  return {
    targetFull: targetFull,
    targetGrid: targetGrid,
    inside: inside,
    rgb: rgb
  };
}

function makeSamplePhoto() {
  let c = document.createElement("canvas");
  c.width = 500;
  c.height = 500;
  let ctx = c.getContext("2d");

  ctx.fillStyle = "#f4f2ee";
  ctx.fillRect(0, 0, 500, 500);

  ctx.fillStyle = "#181818";
  ctx.beginPath();
  ctx.ellipse(250, 225, 118, 145, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(118, 455);
  ctx.quadraticCurveTo(250, 355, 382, 455);
  ctx.lineTo(382, 500);
  ctx.lineTo(118, 500);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#dfd9d0";
  ctx.beginPath();
  ctx.ellipse(250, 238, 86, 108, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#cfc8be";
  ctx.fillRect(222, 326, 56, 62);

  ctx.fillStyle = "#1c1c1c";
  ctx.beginPath();
  ctx.moveTo(158, 195);
  ctx.quadraticCurveTo(210, 125, 290, 138);
  ctx.quadraticCurveTo(340, 150, 344, 205);
  ctx.quadraticCurveTo(300, 165, 248, 170);
  ctx.quadraticCurveTo(192, 174, 158, 195);
  ctx.fill();

  ctx.fillStyle = "#222222";
  ctx.beginPath();
  ctx.ellipse(214, 228, 18, 9, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(286, 228, 18, 9, 0.06, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f5f2ed";
  ctx.beginPath();
  ctx.arc(217, 226, 3.5, 0, Math.PI * 2);
  ctx.arc(289, 226, 3.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#262626";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(190, 205);
  ctx.quadraticCurveTo(214, 196, 236, 204);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(264, 204);
  ctx.quadraticCurveTo(286, 196, 310, 205);
  ctx.stroke();

  ctx.lineWidth = 5;
  ctx.strokeStyle = "#484440";
  ctx.beginPath();
  ctx.moveTo(250, 226);
  ctx.lineTo(244, 266);
  ctx.quadraticCurveTo(250, 272, 258, 266);
  ctx.stroke();

  ctx.fillStyle = "#2b2525";
  ctx.beginPath();
  ctx.moveTo(222, 294);
  ctx.quadraticCurveTo(250, 284, 278, 294);
  ctx.quadraticCurveTo(250, 314, 222, 294);
  ctx.fill();

  let img = new Image();
  img.src = c.toDataURL("image/png");
  return img;
}
