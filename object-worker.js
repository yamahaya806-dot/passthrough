// Classic Worker: MediaPipe's non-module bundle uses importScripts internally.
importScripts("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.36-rc.20260613/vision_bundle.js");

const { FilesetResolver, ObjectDetector } = Vision;
let detector = null;
let busy = false;

self.onmessage = async (event) => {
  const message = event.data;

  if (message.type === "init") {
    try {
      postMessage({ type: "status", message: "MediaPipeライブラリ読み込み中" });

      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.36-rc.20260613/wasm"
      );

      postMessage({ type: "status", message: "物体認識モデル読み込み中" });

      detector = await ObjectDetector.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: "https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float16/1/efficientdet_lite0.tflite",
          delegate: "CPU"
        },
        runningMode: "VIDEO",
        maxResults: 12,
        scoreThreshold: 0.45
      });

      postMessage({ type: "ready" });
    } catch (error) {
      postMessage({ type: "error", message: error?.stack || error?.message || String(error) });
    }
    return;
  }

  if (message.type === "frame") {
    const bitmap = message.bitmap;
    if (!detector || busy) { bitmap?.close(); return; }
    busy = true;
    try {
      const result = detector.detectForVideo(bitmap, message.timestamp);
      const items = (result.detections || []).map((detection) => {
        const category = detection.categories?.[0];
        return {
          name: category?.categoryName || "object",
          box: [detection.boundingBox.originX, detection.boundingBox.originY, detection.boundingBox.width, detection.boundingBox.height],
          score: category?.score || 0
        };
      });
      postMessage({ type: "result", items });
    } catch (error) {
      postMessage({ type: "error", message: error?.stack || error?.message || String(error) });
    } finally {
      bitmap?.close();
      busy = false;
    }
    return;
  }

  if (message.type === "close") {
    try { detector?.close(); } catch (_) {}
    close();
  }
};
