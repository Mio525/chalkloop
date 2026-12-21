// Preserve an integer number of pixels per QR module, including the quiet zone.
export async function saveSheet(title: string, images: string[]) {
  const codes = await Promise.all(
    images.map(async (src) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      return image;
    }),
  );
  const canvas = document.createElement("canvas");
  canvas.width = 1680;
  canvas.height = 940;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fffcf4";
  ctx.fillRect(0, 0, 1680, 940);
  ctx.fillStyle = "#12368a";
  ctx.fillRect(0, 0, 1680, 100);
  ctx.font = 'bold 46px "DM Sans Variable",sans-serif';
  ctx.fillStyle = "white";
  ctx.fillText("Chalkloop", 56, 66);
  ctx.textAlign = "right";
  ctx.font = '36px "DM Sans Variable",sans-serif';
  ctx.fillText("mio525.github.io/chalkloop/", 1624, 64);
  ctx.textAlign = "center";
  ctx.fillStyle = "#14244a";
  ctx.font = '660 66px "DM Sans Variable",sans-serif';
  ctx.fillText(title, 840, 206, 1550);
  ctx.font = '36px "DM Sans Variable",sans-serif';
  ctx.fillText(
    "Choose Scan → Open file or image, or scan any two codes.",
    840,
    272,
  );
  ctx.imageSmoothingEnabled = false;
  for (const [i, img] of codes.entries()) {
    const modules = img.naturalWidth / 8;
    const side = modules * Math.floor(512 / modules);
    const x = 300 + i * 540;
    ctx.fillStyle = "white";
    ctx.fillRect(x - 256, 322, 512, 512);
    ctx.drawImage(img, x - side / 2, 578 - side / 2, side, side);
    ctx.fillStyle = "#14244a";
    ctx.fillText(i === 2 ? "Spare" : "Code " + (i + 1), x, 890);
  }
  const link = document.createElement("a");
  link.download =
    title
      .replace(/[^a-z0-9 -]/gi, "")
      .trim()
      .slice(0, 65) + "-Chalkloop.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
}
