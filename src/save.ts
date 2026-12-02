import { SCALE, svgOf, type QrCode } from "./qr";

function download(href: string, name: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = name;
  a.click();
}

/** Saves the code as an SVG file: it stays sharp at any size. */
export function saveSvg(code: QrCode, name: string) {
  download(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgOf(code))}`, name);
}

/** Saves the code as a PNG: the SVG drawn onto a canvas at a whole number of pixels per module, so every edge stays sharp. */
export async function savePng(code: QrCode, name: string) {
  const source = URL.createObjectURL(new Blob([svgOf(code)], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.src = source;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = code.side * SCALE;
    canvas.getContext("2d")?.drawImage(img, 0, 0);
    download(canvas.toDataURL("image/png"), name);
  } finally {
    URL.revokeObjectURL(source);
  }
}
