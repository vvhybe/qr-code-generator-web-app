import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Download, type Page } from "@playwright/test";

// jsQR, a QR reader, runs in the page: what a phone's camera would read off the code on screen, or off a saved file
const JSQR = join(process.cwd(), "node_modules/jsqr/dist/jsQR.js");

const field = (page: Page) => page.getByRole("textbox", { name: "text or link" });
const code = (page: Page) => page.getByRole("img", { name: /^QR code/ });
const savePng = (page: Page) => page.getByRole("button", { name: "save as png" });
const saveSvg = (page: Page) => page.getByRole("button", { name: "save as svg" });

/** Reads a picture with jsQR, in the page: an SVG's markup or a PNG, as a data URL. */
async function read(page: Page, url: string) {
  await page.addScriptTag({ path: JSQR });
  return page.evaluate(async (src) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const size = 600;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(img, 0, 0, size, size);
    const { data } = ctx.getImageData(0, 0, size, size);
    const jsQR = (
      window as unknown as { jsQR: (d: Uint8ClampedArray, w: number, h: number) => { data: string } | null }
    ).jsQR;
    return jsQR(data, size, size)?.data ?? null;
  }, url);
}

/** What the code on screen says. */
async function onScreen(page: Page) {
  const svg = await code(page).evaluate((el) => {
    const clone = el.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    // the path takes its colour from a class on the page: a picture of its own needs it written in
    clone.querySelector("path")!.setAttribute("fill", "#000");
    return clone.outerHTML;
  });
  return read(page, `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
}

async function saved(page: Page, button: ReturnType<typeof savePng>) {
  const [download] = await Promise.all([page.waitForEvent("download"), button.click()]);
  return download;
}
const bytes = async (d: Download) => readFileSync((await d.path())!);

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("a first visit shows the code of vvhybe.com", async ({ page }) => {
  await expect(field(page)).toHaveValue("https://vvhybe.com");
  await expect(code(page)).toHaveAccessibleName("QR code for https://vvhybe.com");
  expect(await onScreen(page)).toBe("https://vvhybe.com");
});

test("the code redraws as you type, and the text is kept for the next visit", async ({ page }) => {
  await field(page).fill("hello from qr.vvhybe.app");
  await expect(code(page)).toHaveAccessibleName("QR code for hello from qr.vvhybe.app");
  expect(await onScreen(page)).toBe("hello from qr.vvhybe.app");
  await page.reload();
  await expect(field(page)).toHaveValue("hello from qr.vvhybe.app");
});

test("saved as a png, sharp and named after what it says, and it scans", async ({ page }) => {
  await field(page).fill("hello");
  const png = await saved(page, savePng(page));
  expect(png.suggestedFilename()).toBe("qr-hello.png");
  const file = await bytes(png);
  expect(file.subarray(1, 4).toString("ascii")).toBe("PNG");
  // version 1 is 21 modules a side, 29 with its quiet zone, and each module is 16 pixels
  expect([file.readUInt32BE(16), file.readUInt32BE(20)]).toEqual([464, 464]);
  expect(await read(page, `data:image/png;base64,${file.toString("base64")}`)).toBe("hello");
});

test("saved as an svg too, a picture of its own that scans", async ({ page }) => {
  await field(page).fill("https://vvhybe.com/work/");
  const svg = await saved(page, saveSvg(page));
  expect(svg.suggestedFilename()).toBe("qr-vvhybe-com-work.svg");
  const text = (await bytes(svg)).toString("utf8");
  const parsed = await page.evaluate(
    (t) => new DOMParser().parseFromString(t, "image/svg+xml").documentElement.nodeName,
    text,
  );
  expect(parsed).toBe("svg");
  expect(await read(page, `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`)).toBe(
    "https://vvhybe.com/work/",
  );
});

test("clicking the code saves it, as the original did", async ({ page }) => {
  const [download] = await Promise.all([page.waitForEvent("download"), code(page).click()]);
  expect(download.suggestedFilename()).toBe("qr-vvhybe-com.png");
});

test("nothing to draw, or more than a code can hold, says so", async ({ page }) => {
  await field(page).fill("");
  await expect(page.getByText("Type something to see its code.")).toBeVisible();
  await expect(savePng(page)).toBeDisabled();
  await expect(saveSvg(page)).toBeDisabled();
  await field(page).fill("a".repeat(3000));
  await expect(page.getByText("That's more than a QR code can hold. Try something shorter.")).toBeVisible();
  await expect(code(page)).toHaveCount(0);
});

test("a Wi-Fi network becomes a code that phones join it with", async ({ page }) => {
  await page.getByRole("group", { name: "what the code holds" }).getByRole("button", { name: "wi-fi" }).click();
  await expect(page.getByText("Name the network to see its code.")).toBeVisible();
  await page.getByRole("textbox", { name: "network name" }).fill("home;net");
  await expect(page.getByText("Add its password, or say it's open.")).toBeVisible();
  await page.getByLabel("password", { exact: true }).fill("p@ss:word");
  await expect(code(page)).toHaveAccessibleName("QR code to join home;net");
  // the format's own characters come escaped, so the phone reads the name and password whole
  expect(await onScreen(page)).toBe(String.raw`WIFI:T:WPA;S:home\;net;P:p@ss\:word;;`);

  await page.getByLabel("hidden network").check();
  expect(await onScreen(page)).toBe(String.raw`WIFI:T:WPA;S:home\;net;P:p@ss\:word;H:true;;`);

  await page.getByRole("combobox", { name: "security" }).selectOption("nopass");
  await expect(page.getByLabel("password", { exact: true })).toHaveCount(0);
  expect(await onScreen(page)).toBe(String.raw`WIFI:T:nopass;S:home\;net;H:true;;`);

  const png = await saved(page, savePng(page));
  expect(png.suggestedFilename()).toBe("wifi-home-net.png");
});

test("the password is hidden until asked for, and never kept", async ({ page }) => {
  await page.getByRole("button", { name: "wi-fi" }).click();
  await page.getByRole("textbox", { name: "network name" }).fill("home");
  const password = page.getByLabel("password", { exact: true });
  await password.fill("a secret of mine");
  await expect(password).toHaveAttribute("type", "password");
  await page.getByRole("button", { name: "show the password" }).click();
  await expect(password).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "hide the password" }).click();
  await expect(password).toHaveAttribute("type", "password");

  const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }));
  expect(stored).not.toContain("a secret of mine");
  expect(stored).not.toContain("home");
  await page.reload();
  // a new visit opens on the text, the form empty
  await expect(field(page)).toBeVisible();
  await page.getByRole("button", { name: "wi-fi" }).click();
  await expect(page.getByRole("textbox", { name: "network name" })).toHaveValue("");
});

test("the code fits a 320 px phone, whole", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.reload();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const box = (await code(page).boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(320);
  expect(box.width).toBeGreaterThan(200);
  expect(await onScreen(page)).toBe("https://vvhybe.com");
});

test("on paper, the code stays black on white, so it always scans", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.reload();
  const colours = await code(page).evaluate((el) => ({
    ground: getComputedStyle(el).backgroundColor,
    ink: getComputedStyle(el.querySelector("path")!).fill,
  }));
  expect(colours).toEqual({ ground: "rgb(255, 255, 255)", ink: "rgb(0, 0, 0)" });
});
