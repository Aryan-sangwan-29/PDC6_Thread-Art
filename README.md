# ThreadArt — Circular Nail & Thread Portrait Studio

## Problem Statement & Overview

Creating realistic circular string art portraits usually requires either expensive desktop software, complex math setup, or hours of manual trial and error—and most basic web generators produce blurry, low-contrast results that lose facial details.

**ThreadArt** solves this by bringing a high-precision, zero-dependency circular string art studio directly into the browser. Anyone can upload a portrait photo and watch 260 nails weave 3,600 adaptive threads live on canvas, record the animation as a video at custom speeds, and export a real-world pin-to-pin blueprint.

## How It Works

1. **Photo Preparation:** The uploaded image is automatically center-cropped, sharpened using an unsharp mask, and normalized for balanced contrast inside a circular frame.
2. **Nail Geometry:** 260 evenly spaced nail coordinates are mapped along the circumference of the circular board.
3. **Adaptive Thread Weaving:** On every step, the engine evaluates candidate pin-to-pin chords against the remaining target tones, selects the highest-accuracy path, and blends each thread into the canvas buffer so eyes, hair, and facial contours stay sharp.
4. **Live Capture & Export:** While threads weave in real time at the chosen speed, the browser's `captureStream` and `MediaRecorder` APIs record the canvas directly for instant video download alongside HD PNG and `.txt` blueprint exports.

## Live Demo

**[Launch ThreadArt on Vercel](https://YOUR-VERCEL-LINK.vercel.app)**

## Folder Structure

```text
PDC6_Thread-Art/
├── index.html
├── README.md
├── css/
│   ├── base.css        # Base reset, buttons, and color dots
│   └── style.css       # Layout, soft-matte cards, and canvas stage
└── js/
    ├── settings.js     # Board constants, themes, and speed presets
    ├── photo.js        # Auto-crop, sharpening, and tone mapping
    ├── draw.js         # Circular nail geometry and adaptive thread engine
    ├── save.js         # Live video recording, PNG & blueprint export
    └── script.js       # UI controls, animation loop, and replay logic

## Features

- **100% Client-Side & Zero Dependencies:** Runs completely in the browser with no backend, no frameworks, and no external libraries.
- **Auto-Precision Thread Engine:** Automatically crops, sharpens, and balances portrait tones so facial details (eyes, hair, and contours) stay crisp and accurate.
- **4 Board & Thread Styles:** Switch between `Ivory & Ink`, `Midnight Gold`, `Rose Cocoa`, and `True Color`.
- **Adjustable Weaving & Video Speeds:** Control live animation and recording speed (`Normal`, `1x`, `2x`, `3x`, `4x`, `5x`, `6x`, `10x`) with Pause and Replay support.
- **Instant Exports:**
  - **Download Photo:** High-resolution circular portrait (`.png`)
  - **Save Video:** Live weaving animation video (`.webm` / `.mp4`)
  - **Pin Blueprint:** Complete pin-to-pin sequence (`.txt`) for physical string art boards

## Tech Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES6)
- **Graphics & Rendering:** HTML5 Canvas 2D API
- **Video Recording:** MediaRecorder & `captureStream` API
- **Deployment:** GitHub & Vercel