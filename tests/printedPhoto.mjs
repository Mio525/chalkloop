// Use the rasterized printout as the source and draw marks independently of the reader.
export const printedPhoto =
  (p, src) =>
  async (angle, size, bad = false, shift = false, variant = 0, damage = "") =>
    Buffer.from(
      await p.evaluate(
        async ({ src, angle, size, bad, shift, variant, damage }) => {
          const testHelp = variant;
          variant = Math.max(0, variant);
          const im = new Image();
          im.src = src;
          await im.decode();
          const can = document.createElement("canvas"),
            w = (can.width = im.width),
            h = (can.height = im.height);
          const ctx = can.getContext("2d");
          ctx.drawImage(im, 0, 0);
          const { data } = ctx.getImageData(0, 0, w, h);
          const frames = [];
          for (let y = 0; y < h; y++) {
            let x0 = 0;
            for (let x = 0; x < w; x++)
              if (data[4 * (y * w + x)] > 100) {
                if (
                  x - x0 > w * 0.31 &&
                  (!frames.length ||
                    y - frames.at(-1).y > h * 0.019 ||
                    x0 - frames.at(-1).x > w * 0.3)
                ) {
                  if (
                    frames.every(
                      (a) => Math.abs(a.y - y) > 20 || Math.abs(a.x - x0) > 20,
                    )
                  )
                    frames.push({ x: x0, y, width: x - x0 });
                }
                x0 = x + 1;
              }
          }
          if (frames.length !== 12) throw Error(JSON.stringify(frames));
          let i = 0;
          for (const { x, y, width } of frames.filter((_, i) => i % 4 < 2)) {
            ctx.save();
            ctx.translate(x, y);
            ctx.scale(width / 400, width / 400);
            function mark(col, row, tone) {
              ctx.fillStyle = tone;
              ctx.beginPath();
              ctx.ellipse(
                101 +
                  80 * col +
                  (variant > 0 ? ((variant * 3 + i) % 7) - 3 : 0),
                105 +
                  72 * row +
                  (variant > 0 ? ((variant + 3 * i) % 7) - 3 : 0),
                15,
                17,
                0.35,
                0,
                2 * Math.PI,
              );
              ctx.fill();
            }
            if (!bad || i !== 3)
              mark(
                shift && i === 0 ? 1 : (i + variant) % 4,
                0,
                bad && i === 4 ? "#ababab" : "#3b3a39",
              );
            if (bad && i === 2) mark(0, 0, "#333");
            mark((i + 1) % 4, 1, "#494541");
            if (testHelp === -2) {
              ctx.fillStyle = "white";
              ctx.fillRect(310, 208, 58, 39);
            } else if ((i + Math.max(variant, 0)) % 2 === 0) {
              ctx.fillStyle = testHelp === -1 && i === 2 ? "#aaa" : "#343438";
              ctx.beginPath();
              ctx.ellipse(
                345 + (variant > 0 ? (i % 3) - 1 : 0),
                228,
                11,
                12,
                0.1,
                0,
                Math.PI * 2,
              );
              ctx.fill();
            }
            // Negative controls deliberately damage the printed identifiers or frame.
            if (
              damage === "no-id" ||
              damage === "no-corner" ||
              damage === "open"
            ) {
              ctx.fillStyle = "white";
              if (damage === "no-id") ctx.fillRect(84, 212, 224, 30);
              if (damage === "no-corner") ctx.fillRect(14, 14, 37, 37);
              if (damage === "open") ctx.fillRect(388, -2, 16, 264);
            } else if (damage === "two-ids") {
              ctx.fillStyle = "black";
              ctx.fillRect(91 + 40 * ((i + 3) % 6), 219, 18, 18);
            }
            ctx.restore();
            i++;
          }
          const out = document.createElement("canvas");
          out.width = out.height = size;
          const g = out.getContext("2d");
          g.fillStyle = "#b7a994";
          g.fillRect(0, 0, size, size);
          g.translate(size / 2, size / 2);
          g.rotate((angle * Math.PI) / 180);
          const scale = (size * 0.86) / h;
          g.scale(scale, scale);
          g.transform(
            1,
            0.03,
            variant ? ((variant % 9) - 4) * 0.032 : 0.07,
            1,
            0,
            0,
          );
          if (variant && variant % 3 === 0) g.filter = "blur(0.7px)";
          g.drawImage(can, -w / 2, -h / 2);
          const tint = g.createLinearGradient(-w / 2, 0, w / 2, 0);
          tint.addColorStop(
            0,
            variant
              ? "rgba(10,5,0," + (0.08 + 0.055 * (variant % 7)) + ")"
              : "#10080037",
          );
          tint.addColorStop(1, "#120c0300");
          g.fillStyle = tint;
          g.fillRect(-w / 2, -h / 2, w, h);
          return out
            .toDataURL(
              "image/jpeg",
              variant ? 0.45 + 0.09 * (variant % 6) : 0.77,
            )
            .split(",")[1];
        },
        { src, angle, size, bad, shift, variant, damage },
      ),
      "base64",
    );
