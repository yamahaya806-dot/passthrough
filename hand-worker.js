importScripts("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.36-rc.20260613/vision_bundle.js");
const { FilesetResolver, HandLandmarker } = Vision;
let landmarker = null;
let busy = false;
self.onmessage = async (event) => {
  const m = event.data;
  if (m.type === "init") {
    try {
      const vision = await FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.36-rc.20260613/wasm");
      landmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
          delegate: "CPU"
        },
        runningMode: "VIDEO",
        numHands: 1,
        minHandDetectionConfidence: 0.55,
        minHandPresenceConfidence: 0.55,
        minTrackingConfidence: 0.5
      });
      postMessage({ type: "ready" });
    } catch (error) {
      postMessage({ type: "error", message: error?.stack || error?.message || String(error) });
    }
    return;
  }
  if (m.type === "frame") {
    if (!landmarker || busy) { m.bitmap?.close(); return; }
    busy = true;
    try {
      const result = landmarker.detectForVideo(m.bitmap, m.timestamp);
      const landmarks = result.landmarks?.[0] || null;
      const handedness = result.handedness?.[0]?.[0]?.categoryName || "Unknown";
      postMessage({ type: "result", landmarks, handedness });
    } catch (error) {
      postMessage({ type: "error", message: error?.message || String(error) });
    } finally {
      m.bitmap?.close();
      busy = false;
    }
    return;
  }
  if (m.type === "close") {
    try { landmarker?.close(); } catch (_) {}
    close();
  }
};