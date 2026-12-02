import { create } from "qrcode";

/** The white margin a scanner needs around a QR code, in modules. */
export const QR_QUIET = 4;
/** Pixels per module in a saved picture: big enough to print, small enough to send. */
export const SCALE = 16;

/** A QR code drawn as one SVG path: its version, its side in modules (margin included), the dark modules. */
export type QrCode = { version: number; side: number; path: string };

/** The code for a text, or null when there's nothing to encode or too much to fit in a QR code. */
export function qrCode(text: string): QrCode | null {
  if (!text) return null;
  let qr;
  try {
    qr = create(text, { errorCorrectionLevel: "M" });
  } catch {
    return null;
  }
  const { modules, version } = qr;
  // each row's runs of dark modules become one rectangle apiece
  let path = "";
  for (let r = 0; r < modules.size; r++) {
    for (let c = 0; c < modules.size; c++) {
      if (!modules.get(r, c)) continue;
      const start = c;
      while (c + 1 < modules.size && modules.get(r, c + 1)) c++;
      const run = c - start + 1;
      path += `M${start + QR_QUIET} ${r + QR_QUIET}h${run}v1h-${run}z`;
    }
  }
  return { version, side: modules.size + 2 * QR_QUIET, path };
}

/** The code as an SVG file of its own: black on white, every edge sharp, `SCALE` pixels a module. */
export function svgOf(code: QrCode) {
  const px = code.side * SCALE;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 ${code.side} ${code.side}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path fill="#000" d="${code.path}"/></svg>`;
}

/** A file name from what the code says: fileName("qr", "https://vvhybe.com", "png") is "qr-vvhybe-com.png". */
export function fileName(kind: string, text: string, ext: "png" | "svg") {
  const slug = text
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40)
    .replace(/-$/, "");
  return `${kind}-${slug || "code"}.${ext}`;
}
