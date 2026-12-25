/* ==========================================================================
   Crema for Cafes · scan.js
   Reads a QR code with the camera. The picture stays on this device.
   Newer Android phones can read codes by themselves; js/vendor/jsQR.js does it
   for iPhones and laptops, and is only fetched when it's needed.
   ========================================================================== */
const scanner = (() => {
  let stream = null, timer = null, reader = null;

  async function getReader() {
    if (reader) return reader;
    if ("BarcodeDetector" in window) {
      try {
        if ((await BarcodeDetector.getSupportedFormats()).includes("qr_code")) {
          const d = new BarcodeDetector({ formats: ["qr_code"] });
          return (reader = async video => (await d.detect(video))[0]?.rawValue);
        }
      } catch { /* fall through to jsQR */ }
    }
    await new Promise((ok, no) => {
      const s = document.createElement("script");
      s.src = "js/vendor/jsQR.js"; s.onload = ok; s.onerror = no;
      document.head.append(s);
    });
    const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d", { willReadFrequently: true });
    return (reader = async video => {
      const scale = Math.min(1, 640 / Math.max(video.videoWidth, video.videoHeight));
      canvas.width = video.videoWidth * scale; canvas.height = video.videoHeight * scale;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
      return jsQR(img.data, img.width, img.height)?.data;
    });
  }

  // Calls found(text) once, then stops. Throws if the camera can't be used.
  async function start(video, found) {
    stop();
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("no camera");
    const mine = (stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false }));
    // Moved to another page while the browser was asking for permission
    if (!video.isConnected) { stop(); return; }
    video.srcObject = mine;
    await video.play();
    const read = await getReader();
    const look = async () => {
      if (stream !== mine) return;
      if (!video.isConnected) { stop(); return; }
      let text = "";
      try { if (video.videoWidth) text = await read(video); } catch { /* one bad frame; try the next */ }
      if (stream !== mine) return;
      if (text) { stop(); found(text); } else timer = setTimeout(look, 160);
    };
    look();
  }
  function stop() {
    clearTimeout(timer);
    stream?.getTracks().forEach(t => t.stop());
    stream = null;
  }
  return { start, stop };
})();
