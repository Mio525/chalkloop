import QR from "qrcode";
import jsQR from "jsqr";

// Both the hosted viewer and the single-file viewer embed this worker.
self.onmessage = async ({ data: { id, payload } }) => {
  try {
    if (typeof payload === "object" && payload.image) {
      // Decode the actual PNGs on the worker without forcing a synchronous
      // GPU readback from the main document. Other browsers use read().
      const bytes = Uint8Array.from(atob(payload.image.split(",")[1]), (c) =>
        c.charCodeAt(0),
      );
      const bitmap = await createImageBitmap(
        new Blob([bytes], { type: "image/png" }),
      );
      try {
        const size = Math.round(bitmap.width * 0.3);
        const ctx = new OffscreenCanvas(size, size).getContext("2d", {
          willReadFrequently: true,
        })!;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(bitmap, 0, 0, size, size);
        const result = jsQR(
          ctx.getImageData(0, 0, size, size).data,
          size,
          size,
          { inversionAttempts: "dontInvert" },
        )?.data;
        self.postMessage({ id, result });
      } finally {
        bitmap.close();
      }
      return;
    }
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
