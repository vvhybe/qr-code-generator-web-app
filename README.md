# qr code

Type anything, get its QR code.

**Use it: [qr.vvhybe.app](https://qr.vvhybe.app)**

![qr code's blue violet QR code, and its name](public/og.png)

## What it does

- A link or a line of text becomes its QR code as you type, black on white so it always scans.
- A Wi-Fi network becomes a code that phones join it with: its name, its security (WPA, WEP or open), its
  password, and whether it's hidden.
- Saves the code as a PNG, sharp at sixteen pixels a module, or as an SVG that stays sharp at any size. Clicking
  the code saves it too.
- Keeps your text in your browser for the next visit, and nowhere else. The Wi-Fi form is never kept: a password
  stays on the page.
- Night by default, paper when your device is in light mode; the code stays black on white in both. Installs to a
  home screen.

## What it kept, and what's new

I first built it in February 2023, as the web twin of my
[Android app](https://github.com/vvhybe/qr-code-generator-mobile-app): a white card, the QR of its title in blue
violet, a button with a bounce, and a code you click to save. That's still its signature.

New since then: the code draws as you type, the SVG, the Wi-Fi form, light mode, a rebuild in Vite, React and
TypeScript, and tests. The browser tests read every code with a QR reader, on screen and in the saved files, so a
code that wouldn't scan fails them.

The 2023 version is still here, untouched, at the
[`original`](https://github.com/vvhybe/qr-code-generator-web-app/tree/original) tag.

## Run it

You need Node 24 and pnpm.

```sh
pnpm install
pnpm dev          # http://localhost:5173
```

Check it:

```sh
pnpm check                # lint, types, formatting
pnpm build && pnpm test   # unit tests, then Playwright against the build
```

The social card is drawn in `assets/og.svg` and rendered with [resvg](https://github.com/linebender/resvg):

```sh
resvg --skip-system-fonts --use-fonts-dir assets/fonts --resources-dir public assets/og.svg public/og.png
```

## Licence

The code is MIT. The app icon and the vvhybe name and mark are not covered, and the fonts are under the SIL Open
Font License. The 2023 version at the `original` tag keeps the MIT licence it was published under. See
[LICENSE](LICENSE) and [NOTICE](NOTICE).

---

[a vvhybe app](https://vvhybe.com)
