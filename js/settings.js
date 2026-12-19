const SETTINGS = {
  canvasSize: 840,
  padding: 28,
  gridSize: 240,
  nails: 260,
  totalLines: 3600,
  minGap: 22,
  recentLimit: 24,
  samplePoints: 56,
  baseAlpha: 0.025,
  detailAlpha: 0.54,
  maxAlpha: 0.62
};

const SPEEDS = {
  normal: { label: "Normal", perSecond: 45 },
  "1": { label: "1x", perSecond: 75 },
  "2": { label: "2x", perSecond: 150 },
  "3": { label: "3x", perSecond: 225 },
  "4": { label: "4x", perSecond: 300 },
  "5": { label: "5x", perSecond: 375 },
  "6": { label: "6x", perSecond: 450 },
  "10": { label: "10x", perSecond: 750 }
};

const THEMES = {
  ivory: {
    name: "Ivory & Ink",
    boardBg: "#F6F0E6",
    boardInner: "#ECE3D3",
    rimColor: "#DFD3BF",
    nailColor: "#6D6052",
    lineColor: [18, 16, 15],
    backColor: "#151928",
    darkBoard: false,
    colorMode: false
  },
  midnight: {
    name: "Midnight Gold",
    boardBg: "#161B2A",
    boardInner: "#1B2134",
    rimColor: "#2C3550",
    nailColor: "#B79663",
    lineColor: [244, 212, 150],
    backColor: "#10131F",
    darkBoard: true,
    colorMode: false
  },
  rose: {
    name: "Rose Cocoa",
    boardBg: "#F4E8E3",
    boardInner: "#EBDCD5",
    rimColor: "#DBC4BC",
    nailColor: "#866262",
    lineColor: [52, 24, 28],
    backColor: "#171725",
    darkBoard: false,
    colorMode: false
  },
  truecolor: {
    name: "True Color",
    boardBg: "#F6F2EA",
    boardInner: "#EEE7DA",
    rimColor: "#DFD5C3",
    nailColor: "#75685A",
    lineColor: [28, 24, 22],
    backColor: "#151928",
    darkBoard: false,
    colorMode: true
  }
};
