import QR from "qrcode";
import jsQR from "jsqr";

// Both the hosted viewer and the single-file viewer embed this worker.
self.onmessage = async ({ data: { id, payload } }) => {
  try {
    if (typeof payload !== "string") {
      const { pixels, width, height } = payload;
      const text = jsQR(pixels, width, height, {
        inversionAttempts: "dontInvert",
      })?.data;
      self.postMessage({ id, result: text });
      return;
    }
    const matrix = QR.create(payload, { errorCorrectionLevel: "M" }).modules;
    try {
      const scale = 10,
        size = (matrix.size + 8) * scale;
      if (
        typeof OffscreenCanvas === "undefined" ||
        typeof OffscreenCanvas.prototype.convertToBlob !== "function"
      ) {
        self.postMessage({
          id,
          matrix: { size: matrix.size, data: matrix.data },
        });
        return;
      }
      const canvas = new OffscreenCanvas(size, size);
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = "black";
      for (let r = 0; r < matrix.size; r++)
        for (let c = 0; c < matrix.size; c++)
          if (matrix.get(r, c))
            ctx.fillRect((c + 4) * scale, (r + 4) * scale, scale, scale);
      const blob = await canvas.convertToBlob();
      const reader = new FileReader();
      reader.onload = () => self.postMessage({ id, result: reader.result });
      reader.onerror = () => self.postMessage({ id, error: true });
      reader.readAsDataURL(blob);
    } catch {
      self.postMessage({
        id,
        matrix: { size: matrix.size, data: matrix.data },
      });
    }
  } catch {
    self.postMessage({ id, error: true });
  }
};
