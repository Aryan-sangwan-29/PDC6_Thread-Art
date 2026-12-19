let recorder = null;
let chunks = [];
let videoUrl = null;
let videoType = "video/webm";

function pickVideoType() {
  let types = [
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm",
    "video/mp4"
  ];

  if (typeof MediaRecorder === "undefined") {
    return "";
  }

  for (let i = 0; i < types.length; i++) {
    if (MediaRecorder.isTypeSupported(types[i])) {
      return types[i];
    }
  }

  return "";
}

function clearVideo() {
  if (videoUrl) {
    URL.revokeObjectURL(videoUrl);
    videoUrl = null;
  }
  chunks = [];
}

function startVideo(canvas, onDone) {
  clearVideo();

  if (typeof canvas.captureStream !== "function" || typeof MediaRecorder === "undefined") {
    return false;
  }

  try {
    let stream = canvas.captureStream(30);
    let mime = pickVideoType();
    let options = {};
    if (mime !== "") {
      options = { mimeType: mime, videoBitsPerSecond: 5500000 };
      videoType = mime;
    } else {
      videoType = "video/webm";
    }

    recorder = new MediaRecorder(stream, options);
    chunks = [];

    recorder.ondataavailable = function (event) {
      if (event.data && event.data.size > 0) {
        chunks.push(event.data);
      }
    };

    recorder.onstop = function () {
      if (chunks.length > 0) {
        let blob = new Blob(chunks, { type: videoType });
        videoUrl = URL.createObjectURL(blob);
        if (onDone) onDone(true);
      } else {
        if (onDone) onDone(false);
      }
    };

    recorder.start(250);
    return true;
  } catch (err) {
    recorder = null;
    return false;
  }
}

function pauseVideo() {
  if (recorder && recorder.state === "recording") {
    recorder.pause();
  }
}

function resumeVideo() {
  if (recorder && recorder.state === "paused") {
    recorder.resume();
  }
}

function stopVideo() {
  if (recorder && (recorder.state === "recording" || recorder.state === "paused")) {
    recorder.stop();
  }
}

function videoReady() {
  return videoUrl !== null;
}

function saveVideo(speedName) {
  if (!videoUrl) return;
  let ext = "webm";
  if (videoType.indexOf("mp4") !== -1) {
    ext = "mp4";
  }
  let link = document.createElement("a");
  link.href = videoUrl;
  link.download = "ThreadArt-" + speedName + "." + ext;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function savePhoto(canvas) {
  let link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = "ThreadArt-portrait.png";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function savePins(pinList, nailCount, themeName) {
  if (!pinList || pinList.length < 2) return;

  let text = [];
  text.push("ThreadArt Pin-to-Pin Blueprint");
  text.push("==============================");
  text.push("Total Nails: " + nailCount);
  text.push("Total Threads: " + (pinList.length - 1));
  text.push("Style: " + themeName);
  text.push("");
  text.push("Compact Sequence:");
  text.push(pinList.join(" -> "));
  text.push("");
  text.push("Step-by-Step Guide:");

  for (let i = 1; i < pinList.length; i++) {
    text.push("Step " + i + ": Pin " + pinList[i - 1] + " -> Pin " + pinList[i]);
  }

  let blob = new Blob([text.join("\n")], { type: "text/plain" });
  let url = URL.createObjectURL(blob);
  let link = document.createElement("a");
  link.href = url;
  link.download = "ThreadArt-pin-blueprint.txt";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
