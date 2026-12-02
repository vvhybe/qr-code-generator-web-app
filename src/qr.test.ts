import { create } from "qrcode";
import { describe, expect, it } from "vitest";
import { QR_QUIET, SCALE, fileName, qrCode, svgOf } from "./qr";

/** The dark modules a path draws, as "row,column" keys, the quiet zone taken off. */
function drawn(path: string) {
  const dark = new Set<string>();
  for (const [, x, y, run] of path.matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g))
    for (let c = Number(x); c < Number(x) + Number(run); c++) dark.add(`${Number(y) - QR_QUIET},${c - QR_QUIET}`);
  return dark;
}

describe("qrCode", () => {
  it("has nothing to draw for no text", () => {
    expect(qrCode("")).toBeNull();
  });

  it("draws every dark module of the code, and only those, inside a quiet zone", () => {
    const text = "https://vvhybe.com";
    const code = qrCode(text)!;
    const { modules, version } = create(text, { errorCorrectionLevel: "M" });
    expect(code.version).toBe(version);
    expect(code.side).toBe(modules.size + 2 * QR_QUIET);
    const expected = new Set<string>();
    for (let r = 0; r < modules.size; r++)
      for (let c = 0; c < modules.size; c++) if (modules.get(r, c)) expected.add(`${r},${c}`);
    expect(drawn(code.path)).toEqual(expected);
  });

  it("grows with what it holds", () => {
    expect(qrCode("a")!.version).toBe(1);
    expect(qrCode("a".repeat(300))!.version).toBeGreaterThan(5);
  });

  it("gives up when the text is more than a QR code can hold", () => {
    expect(qrCode("a".repeat(5000))).toBeNull();
  });
});

describe("svgOf", () => {
  it("is a picture of its own: black on white, sharp, at a printable size", () => {
    const code = qrCode("hello")!;
    const svg = svgOf(code);
    expect(svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
    expect(svg).toContain(`viewBox="0 0 ${code.side} ${code.side}"`);
    expect(svg).toContain(`width="${code.side * SCALE}" height="${code.side * SCALE}"`);
    expect(svg).toContain('shape-rendering="crispEdges"');
    expect(svg).toContain('<rect width="100%" height="100%" fill="#fff"/>');
    expect(svg).toContain(`<path fill="#000" d="${code.path}"/>`);
  });
});

describe("fileName", () => {
  it("names the file after what the code says", () => {
    expect(fileName("qr", "https://vvhybe.com", "png")).toBe("qr-vvhybe-com.png");
    expect(fileName("qr", "hello from vvhybe_os", "svg")).toBe("qr-hello-from-vvhybe-os.svg");
  });

  it("keeps the name short, and falls back when nothing is left of it", () => {
    expect(fileName("qr", "x".repeat(80), "png")).toBe(`qr-${"x".repeat(40)}.png`);
    expect(fileName("wifi", "мой дом", "png")).toBe("wifi-code.png");
    expect(fileName("qr", "--", "svg")).toBe("qr-code.svg");
  });
});
