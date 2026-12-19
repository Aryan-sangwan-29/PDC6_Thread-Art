const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

const fileInput = document.getElementById("fileInput");
const dropArea = document.getElementById("dropArea");
const emptyBox = document.getElementById("emptyBox");
const previewBox = document.getElementById("previewBox");
const previewImg = document.getElementById("previewImg");
const fileName = document.getElementById("fileName");
const sampleBtn = document.getElementById("sampleBtn");

const colorBtns = document.querySelectorAll(".colorBtn");
const speedBtns = document.querySelectorAll(".speedBtn");
const speedText = document.getElementById("speedText");

const recordCheck = document.getElementById("recordCheck");
const startBtn = document.getElementById("startBtn");
const resetBtn = document.getElementById("resetBtn");
const pauseBtn = document.getElementById("pauseBtn");
const replayBtn = document.getElementById("replayBtn");

const photoBtn = document.getElementById("photoBtn");
const videoBtn = document.getElementById("videoBtn");
const pinsBtn = document.getElementById("pinsBtn");

const statusEl = document.getElementById("status");
const recTag = document.getElementById("recTag");
const hintBox = document.getElementById("hintBox");
const barFill = document.getElementById("barFill");
const countText = document.getElementById("countText");
const pinText = document.getElementById("pinText");

let userPhoto = null;
let currentTheme = "ivory";
let currentSpeed = "normal";

let running = false;
let paused = false;
let replaying = false;
let loopId = null;

let photoData = null;
let leftGrid = null;
let drawnMap = null;
let canvasData = null;
let smallNails = [];
let bigNails = [];
let nowPin = 0;
let recentList = [];
let usedPairs = {};
let pinList = [];
let lastTheme = "ivory";
let doneLines = 0;
let lastTime = 0;
let extraLines = 0;

function getTheme() {
  return THEMES[currentTheme];
}

function showEmptyBoard() {
  bigNails = makeNails(SETTINGS.nails, SETTINGS.canvasSize, SETTINGS.padding);
  drawBoard(ctx, SETTINGS.canvasSize, getTheme(), bigNails);
}

function updateBar() {
  let total = SETTINGS.totalLines;
  if (replaying) {
    total = pinList.length - 1;
  }

  let percent = 0;
  if (total > 0) {
    percent = (doneLines / total) * 100;
    if (percent > 100) percent = 100;
  }

  barFill.style.width = percent.toFixed(1) + "%";
  countText.textContent = doneLines.toLocaleString() + " / " + total.toLocaleString() + " threads";

  if (doneLines > 0) {
    pinText.textContent = "Current Pin: #" + nowPin;
  } else {
    pinText.textContent = "Current Pin: --";
  }
}

function setStatus(text) {
  statusEl.textContent = text;
}

function updateDownloadButtons() {
  photoBtn.disabled = doneLines === 0;
  pinsBtn.disabled = pinList.length < 2;
  videoBtn.disabled = !videoReady();

  if (videoReady()) {
    videoBtn.classList.add("readyBtn");
  } else {
    videoBtn.classList.remove("readyBtn");
  }
}

function stopLoop() {
  if (loopId) {
    cancelAnimationFrame(loopId);
    loopId = null;
  }
  running = false;
  paused = false;
  recTag.classList.add("hide");
  pauseBtn.textContent = "Pause";
  pauseBtn.disabled = true;
}

function showCanvas() {
  if (!canvasData) return;
  ctx.putImageData(canvasData, 0, 0);
  drawNails(ctx, getTheme(), bigNails);
}

function finishDrawing() {
  showCanvas();
  stopLoop();
  stopVideo();
  updateBar();
  startBtn.disabled = false;
  startBtn.textContent = "Weave Again";
  replayBtn.disabled = pinList.length < 2;
  setStatus("Portrait complete - ready to download");
  updateDownloadButtons();
}

function nextFrame(time) {
  if (!running || paused) return;

  if (lastTime === 0) {
    lastTime = time;
  }

  let seconds = (time - lastTime) / 1000;
  if (seconds > 0.1) seconds = 0.1;
  lastTime = time;

  let speedInfo = SPEEDS[currentSpeed];
  extraLines = extraLines + seconds * speedInfo.perSecond;

  let linesNow = Math.floor(extraLines);
  if (linesNow > 28) linesNow = 28;
  extraLines = extraLines - linesNow;

  let theme = getTheme();
  let pixels = canvasData.data;

  for (let k = 0; k < linesNow; k++) {
    if (replaying) {
      if (doneLines >= pinList.length - 1) {
        finishDrawing();
        return;
      }

      let fromPin = pinList[doneLines];
      let toPin = pinList[doneLines + 1];
      drawLine(pixels, drawnMap, photoData, bigNails[fromPin], bigNails[toPin], theme, doneLines);
      nowPin = toPin;
      doneLines = doneLines + 1;
    } else {
      if (doneLines >= SETTINGS.totalLines) {
        finishDrawing();
        return;
      }

      let nextPin = getNextPin(nowPin, smallNails, leftGrid, recentList, usedPairs);
      let key = makePairKey(nowPin, nextPin);
      usedPairs[key] = true;

      reduceGrid(smallNails[nowPin], smallNails[nextPin], leftGrid, photoData.targetGrid);
      drawLine(pixels, drawnMap, photoData, bigNails[nowPin], bigNails[nextPin], theme, doneLines);

      recentList.push(nextPin);
      if (recentList.length > SETTINGS.recentLimit) {
        recentList.shift();
      }

      nowPin = nextPin;
      pinList.push(nextPin);
      doneLines = doneLines + 1;
    }
  }

  if (linesNow > 0) {
    showCanvas();
    updateBar();
    photoBtn.disabled = false;
    pinsBtn.disabled = false;
  }

  loopId = requestAnimationFrame(nextFrame);
}

function startDrawing(isReplay) {
  if (!userPhoto && !isReplay) return;

  stopLoop();
  stopVideo();
  clearVideo();
  updateDownloadButtons();

  let theme = getTheme();
  let canReplay = isReplay && pinList.length > 1 && currentTheme === lastTheme && photoData !== null;
  let smallPad = Math.round((SETTINGS.padding * SETTINGS.gridSize) / SETTINGS.canvasSize);
  if (smallPad < 2) smallPad = 2;

  smallNails = makeNails(SETTINGS.nails, SETTINGS.gridSize, smallPad);
  bigNails = makeNails(SETTINGS.nails, SETTINGS.canvasSize, SETTINGS.padding);
  drawBoard(ctx, SETTINGS.canvasSize, theme, bigNails);

  canvasData = ctx.getImageData(0, 0, SETTINGS.canvasSize, SETTINGS.canvasSize);
  drawnMap = new Array(SETTINGS.canvasSize * SETTINGS.canvasSize).fill(0);
  hintBox.classList.add("hide");

  if (canReplay) {
    replaying = true;
    nowPin = pinList[0];
    doneLines = 0;
  } else {
    replaying = false;
    lastTheme = currentTheme;
    photoData = preparePhoto(userPhoto, theme);
    leftGrid = photoData.targetGrid.slice();
    nowPin = 0;
    recentList = [0];
    usedPairs = {};
    pinList = [0];
    doneLines = 0;
  }

  extraLines = 0;
  lastTime = 0;
  running = true;
  paused = false;

  if (recordCheck.checked) {
    let started = startVideo(canvas, function () {
      updateDownloadButtons();
    });
    if (started) {
      recTag.classList.remove("hide");
    }
  }

  startBtn.disabled = true;
  resetBtn.disabled = false;
  pauseBtn.disabled = false;
  pauseBtn.textContent = "Pause";
  replayBtn.disabled = true;

  let speedName = SPEEDS[currentSpeed].label;
  if (replaying) {
    setStatus("Replaying at " + speedName + " speed...");
  } else {
    setStatus("Weaving at " + speedName + " speed...");
  }
  updateBar();

  loopId = requestAnimationFrame(nextFrame);
}

function loadPhoto(file) {
  if (!file || file.type.indexOf("image/") !== 0) return;

  let reader = new FileReader();
  reader.onload = function (event) {
    let img = new Image();
    img.onload = function () {
      userPhoto = img;
      previewImg.src = event.target.result;
      fileName.textContent = file.name;
      emptyBox.classList.add("hide");
      previewBox.classList.remove("hide");
      hintBox.classList.add("hide");
      startBtn.disabled = false;
      startBtn.textContent = "Start Weaving";
      resetBtn.disabled = false;
      pinList = [];
      doneLines = 0;
      replayBtn.disabled = true;
      setStatus("Photo loaded - click Start Weaving");
      showEmptyBoard();
      updateBar();
    };
    img.src = event.target.result;
  };
  reader.readAsDataURL(file);
}

fileInput.addEventListener("change", function (event) {
  if (event.target.files && event.target.files[0]) {
    loadPhoto(event.target.files[0]);
  }
});

dropArea.addEventListener("dragover", function (event) {
  event.preventDefault();
  dropArea.classList.add("drag");
});

dropArea.addEventListener("dragleave", function () {
  dropArea.classList.remove("drag");
});

dropArea.addEventListener("drop", function (event) {
  event.preventDefault();
  dropArea.classList.remove("drag");
  if (event.dataTransfer.files && event.dataTransfer.files[0]) {
    loadPhoto(event.dataTransfer.files[0]);
  }
});

sampleBtn.addEventListener("click", function () {
  let img = makeSamplePhoto();
  img.onload = function () {
    userPhoto = img;
    previewImg.src = img.src;
    fileName.textContent = "sample-portrait.png";
    emptyBox.classList.add("hide");
    previewBox.classList.remove("hide");
    hintBox.classList.add("hide");
    startBtn.disabled = false;
    startBtn.textContent = "Start Weaving";
    resetBtn.disabled = false;
    pinList = [];
    doneLines = 0;
    replayBtn.disabled = true;
    setStatus("Sample portrait ready - click Start Weaving");
    showEmptyBoard();
    updateBar();
  };
});

for (let i = 0; i < colorBtns.length; i++) {
  colorBtns[i].addEventListener("click", function () {
    for (let j = 0; j < colorBtns.length; j++) {
      colorBtns[j].classList.remove("active");
    }
    this.classList.add("active");
    currentTheme = this.getAttribute("data-theme");

    if (!running) {
      showEmptyBoard();
      if (userPhoto) {
        startBtn.disabled = false;
        startBtn.textContent = "Start Weaving";
        setStatus("Style changed to " + getTheme().name + " - click Start Weaving");
      }
    }
  });
}

for (let i = 0; i < speedBtns.length; i++) {
  speedBtns[i].addEventListener("click", function () {
    for (let j = 0; j < speedBtns.length; j++) {
      speedBtns[j].classList.remove("active");
    }
    this.classList.add("active");
    currentSpeed = this.getAttribute("data-speed");

    let label = SPEEDS[currentSpeed].label;
    speedText.textContent = label;

    if (running && !paused) {
      if (replaying) {
        setStatus("Replaying at " + label + " speed...");
      } else {
        setStatus("Weaving at " + label + " speed...");
      }
    }
  });
}

startBtn.addEventListener("click", function () {
  startDrawing(false);
});

replayBtn.addEventListener("click", function () {
  startDrawing(true);
});

pauseBtn.addEventListener("click", function () {
  if (!running) return;

  if (paused) {
    paused = false;
    lastTime = 0;
    pauseBtn.textContent = "Pause";
    resumeVideo();
    setStatus("Resumed at " + SPEEDS[currentSpeed].label + " speed...");
    loopId = requestAnimationFrame(nextFrame);
  } else {
    paused = true;
    pauseBtn.textContent = "Resume";
    pauseVideo();
    setStatus("Paused - change speed or resume anytime");
  }
});

resetBtn.addEventListener("click", function () {
  stopLoop();
  stopVideo();
  clearVideo();
  pinList = [];
  doneLines = 0;
  nowPin = 0;
  showEmptyBoard();
  updateBar();
  updateDownloadButtons();
  replayBtn.disabled = true;
  startBtn.disabled = userPhoto === null;
  startBtn.textContent = "Start Weaving";
  if (userPhoto) {
    setStatus("Board reset - click Start Weaving");
  } else {
    setStatus("Upload a photo to begin");
  }
});

photoBtn.addEventListener("click", function () {
  savePhoto(canvas);
});

videoBtn.addEventListener("click", function () {
  saveVideo(SPEEDS[currentSpeed].label.toLowerCase());
});

pinsBtn.addEventListener("click", function () {
  savePins(pinList, SETTINGS.nails, getTheme().name);
});

showEmptyBoard();
updateBar();
