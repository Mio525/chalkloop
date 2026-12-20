import jsQR from "jsqr";

// Find dense square patches before decoding. The grid is relative to the
// long edge, so the same search works on a rotated page or a smaller photo.
function patches({ data, width, height }: ImageData) {
  const size = Math.max(4, Math.round(Math.max(width, height) / 156));
  const cols = Math.floor(width / size),
    rows = Math.floor(height / size);
  const grid = new Uint8Array(cols * rows);
  for (let i = 0; i < grid.length; i++) {
    const x = (i % cols) * size,
      y = Math.floor(i / cols) * size;
    let low = 255,
      high = 0;
    for (let v = y; v < y + size; v += 2)
      for (let u = x; u < x + size; u += 2) {
        const green = data[(v * width + u) * 4 + 1];
        low = Math.min(low, green);
        high = Math.max(high, green);
      }
    if (high - low > 66) grid[i] = 1;
  }

  const result = [];
  for (let i = 0; i < grid.length; i++) {
    if (!grid[i]) continue;
    let left = cols,
      right = 0,
      top = rows,
      bottom = 0;
    const stack = [i];
    grid[i] = 0;
    const visit = (j: number) => {
      if (!grid[j]) return;
      stack.push(j);
      grid[j] = 0;
    };
    // Four connected neighbors leave the gaps between printed codes intact.
    for (let k = 0; k < stack.length; k++) {
      const j = stack[k],
        col = j % cols,
        row = Math.floor(j / cols);
      left = Math.min(col, left);
      right = Math.max(col, right);
      top = Math.min(row, top);
      bottom = Math.max(row, bottom);
      if (col) visit(j - 1);
      if (col + 1 < cols) visit(j + 1);
      visit(j - cols);
      visit(j + cols);
    }
    const w = right - left + 1,
      h = bottom - top + 1;
    if (
      Math.min(w, h) < 10 ||
      Math.max(w, h) > 1.55 * Math.min(w, h) ||
      stack.length < w * h * 0.35
    )
      continue;
    const margin = Math.max(2, Math.ceil(Math.max(w, h) * 0.06));
    const x = Math.max(0, left - margin) * size;
    const y = Math.max(0, top - margin) * size;
    result.push({
      x,
      y,
      w: Math.min(width, (right + 1 + margin) * size) - x,
      h: Math.min(height, (bottom + 1 + margin) * size) - y,
      score: stack.length,
    });
  }
  return result.sort((a, b) => b.score - a.score).slice(0, 33);
}

// Use the photo only in memory. Yield after each code so the caller can
// stop as soon as it has enough data, before decoding the rest of the page.
export function* sheetCodes(image: ImageBitmap) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const scale = Math.min(1, 1900 / Math.max(image.width, image.height));
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  const regions = patches(ctx.getImageData(0, 0, canvas.width, canvas.height));
  const tile = document.createElement("canvas");
  const crop = tile.getContext("2d", { willReadFrequently: true })!;
  for (const { x, y, w, h } of regions) {
    if (w * h > 0.8 * canvas.width * canvas.height) continue;
    for (const factor of [1, 0.82, 1.22]) {
      tile.width = Math.round(w * factor);
      tile.height = Math.round(h * factor);
      crop.drawImage(canvas, x, y, w, h, 0, 0, tile.width, tile.height);
      const qr = jsQR(
        crop.getImageData(0, 0, tile.width, tile.height).data,
        tile.width,
        tile.height,
        { inversionAttempts: "dontInvert" },
      );
      if (qr?.data.startsWith("CQ1.")) {
        yield qr.data;
        break;
      }
    }
  }
}
