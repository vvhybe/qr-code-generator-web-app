import { Download, Eye, EyeOff, Wifi as WifiIcon } from "lucide-react";
import { useId, useMemo, useState, type ReactNode } from "react";
import { cx } from "./lib/cx";
import { QR_QUIET, fileName, qrCode } from "./qr";
import { savePng, saveSvg } from "./save";
import { wifiMissing, wifiPayload, type Security, type Wifi } from "./wifi";

/*
 * qr code, as first built in 2023: type something and get its code, black on white, saved as a picture,
 * with the QR in blue violet. Since then: the code draws as you type, it saves as SVG too, and a Wi-Fi
 * form makes a code that phones join a network with.
 */

/** where the text is kept between visits (never the Wi-Fi form: a password stays on the page) */
export const STORAGE_KEY = "qr";
/** what a first visit shows the code of */
export const DEFAULT_TEXT = "https://vvhybe.com";

// The original's blue violet, and its lighter tint for words on night.
const HUES = "[--qr:#8a2be2] [--qr-lit:#bf88f3] light:[--qr-lit:#8a2be2]";
/** the original's buttons: blue violet, a little bounce when pointed at, a squeeze when pressed */
const BUTTON =
  "flex flex-1 basis-34 items-center justify-center gap-2 rounded-lg px-3 py-2.5 whitespace-nowrap text-sm font-semibold transition-transform disabled:opacity-40 motion-safe:enabled:hover:scale-[1.04] motion-safe:enabled:active:scale-90";
/** a phone's keyboard leaves these as typed: a link is lower-case, a network's name and password are case-sensitive */
const AS_TYPED = { autoCapitalize: "none", autoCorrect: "off", spellCheck: false } as const;
const FIELD =
  "w-full rounded-lg border-2 border-edge bg-fg/5 px-3 py-2.5 outline-none placeholder:text-dim selection:bg-(--qr) selection:text-white focus:border-(--qr)";

type Mode = "text" | "wifi";

/** a few words of a long text, enough to name its code by */
const gist = (text: string) => (text.length > 80 ? `${text.slice(0, 80).trimEnd()}…` : text);

const SECURITY: { id: Security; label: string }[] = [
  { id: "WPA", label: "WPA, WPA2 or WPA3" },
  { id: "WEP", label: "WEP" },
  { id: "nopass", label: "none, it's open" },
];

/** The text this browser left last time; private windows and blocked storage start from the default. */
function recall() {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? DEFAULT_TEXT;
  } catch {
    return DEFAULT_TEXT;
  }
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid gap-1.5">
      <span className="text-xs text-dim">{label}</span>
      {children}
    </label>
  );
}

/** qr code: a text, a link or a Wi-Fi network in, its QR code out, drawn as you type and saved as a picture. */
export function Qr() {
  const [mode, setMode] = useState<Mode>("text");
  const [text, setText] = useState(recall);
  const [wifi, setWifi] = useState<Wifi>({ ssid: "", password: "", security: "WPA", hidden: false });
  const [shown, setShown] = useState(false);
  const passwordId = useId();

  const payload = mode === "text" ? text : (wifiPayload(wifi) ?? "");
  const code = useMemo(() => qrCode(payload), [payload]);
  // what the code is named after, on screen and in its file's name
  const name =
    mode === "text"
      ? { label: `QR code for ${gist(text)}`, file: (ext: "png" | "svg") => fileName("qr", text, ext) }
      : { label: `QR code to join ${gist(wifi.ssid)}`, file: (ext: "png" | "svg") => fileName("wifi", wifi.ssid, ext) };

  const write = (value: string) => {
    setText(value);
    try {
      localStorage.setItem(STORAGE_KEY, value);
    } catch {
      // blocked storage: the code still draws, it just won't be remembered
    }
  };
  const edit = (change: Partial<Wifi>) => setWifi((w) => ({ ...w, ...change }));
  // a password shown and then left (for the text, or an open network) comes back hidden
  const leave = (to: Mode) => {
    setMode(to);
    setShown(false);
  };

  const empty =
    mode === "text"
      ? text
        ? "That's more than a QR code can hold. Try something shorter."
        : "Type something to see its code."
      : wifiMissing(wifi) === "name"
        ? "Name the network to see its code."
        : wifiMissing(wifi) === "password"
          ? "Add its password, or say it's open."
          : "That's more than a QR code can hold.";

  const png = () => code && savePng(code, name.file("png"));

  return (
    <div className={cx("flex w-full flex-col items-center gap-4 font-ui", HUES)}>
      <div className="grid w-full max-w-3xl gap-7 rounded-3xl p-5 glass sm:p-7 md:grid-cols-[1fr_auto] md:gap-10">
        <div className="grid content-start gap-5">
          <h2 className="text-2xl font-bold tracking-tight">
            <span className="text-(--qr-lit)">QR</span> code generator
          </h2>

          <div role="group" aria-label="what the code holds" className="flex w-fit rounded-lg border border-edge p-0.5">
            {(
              [
                ["text", "text or link"],
                ["wifi", "wi-fi"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                aria-pressed={mode === id}
                onClick={() => leave(id)}
                className={cx(
                  "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold",
                  mode === id ? "bg-(--qr) text-white" : "text-dim hover:text-fg",
                )}
              >
                {id === "wifi" && <WifiIcon aria-hidden className="size-3.5" />}
                {label}
              </button>
            ))}
          </div>

          {mode === "text" ? (
            <div className="grid gap-1.5">
              <Field label="text or link">
                <textarea
                  value={text}
                  rows={3}
                  {...AS_TYPED}
                  placeholder="e.g. https://vvhybe.com"
                  onChange={(e) => write(e.target.value)}
                  className={cx(FIELD, "resize-none break-all")}
                />
              </Field>
              <p className="text-xs text-dim">What you type here is kept in this browser, for next time.</p>
            </div>
          ) : (
            <div className="grid gap-4">
              <Field label="network name">
                <input
                  value={wifi.ssid}
                  autoComplete="off"
                  {...AS_TYPED}
                  placeholder="e.g. home"
                  onChange={(e) => edit({ ssid: e.target.value })}
                  className={FIELD}
                />
              </Field>
              <Field label="security">
                <select
                  value={wifi.security}
                  onChange={(e) => {
                    edit({ security: e.target.value as Security });
                    setShown(false);
                  }}
                  className={cx(FIELD, "*:bg-bg")}
                >
                  {SECURITY.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </Field>
              {wifi.security !== "nopass" && (
                <div className="grid gap-1.5">
                  <label htmlFor={passwordId} className="text-xs text-dim">
                    password
                  </label>
                  <div className="relative">
                    <input
                      id={passwordId}
                      type={shown ? "text" : "password"}
                      value={wifi.password}
                      autoComplete="off"
                      {...AS_TYPED}
                      onChange={(e) => edit({ password: e.target.value })}
                      className={cx(FIELD, "pr-11")}
                    />
                    <button
                      type="button"
                      aria-label={shown ? "hide the password" : "show the password"}
                      title={shown ? "hide the password" : "show the password"}
                      onClick={() => setShown((s) => !s)}
                      className="absolute inset-y-0 right-0 grid w-11 place-items-center text-dim hover:text-fg"
                    >
                      {shown ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>
              )}
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={wifi.hidden}
                  onChange={(e) => edit({ hidden: e.target.checked })}
                  className="size-4 accent-(--qr)"
                />
                hidden network
              </label>
              <p className="text-xs text-dim">The password stays on this page: it isn't sent anywhere, or kept.</p>
            </div>
          )}
        </div>

        <div className="grid content-start justify-items-center gap-3 md:w-72">
          {code ? (
            // the original saved the code when it was clicked: it still does, the buttons below are the way for keys
            <div onClick={png} className="w-full max-w-72 cursor-pointer">
              <svg
                role="img"
                aria-label={name.label}
                viewBox={`0 0 ${code.side} ${code.side}`}
                shapeRendering="crispEdges"
                className="aspect-square w-full rounded-2xl bg-white shadow-[0_10px_30px_rgb(0_0_0/0.35)] ring-1 ring-fg/15"
              >
                <path d={code.path} className="fill-black" />
              </svg>
            </div>
          ) : (
            // the status below says it to a screen reader
            <p
              aria-hidden
              className="grid aspect-square w-full max-w-72 place-items-center rounded-2xl border-2 border-dashed border-edge p-6 text-center text-sm text-dim"
            >
              {empty}
            </p>
          )}
          {/* always in the page, so a screen reader hears it change: why there's no code, or nothing */}
          <p role="status" className="sr-only">
            {code ? "" : empty}
          </p>

          <p className="h-4 text-xs text-dim tabular-nums">
            {code && (
              <>
                version {code.version} · {code.side - 2 * QR_QUIET}×{code.side - 2 * QR_QUIET} modules
              </>
            )}
          </p>

          <div className="flex w-full max-w-72 flex-wrap gap-2">
            <button disabled={!code} onClick={png} className={cx(BUTTON, "bg-(--qr) text-white")}>
              <Download aria-hidden className="size-4" />
              save as png
            </button>
            <button
              disabled={!code}
              onClick={() => code && saveSvg(code, name.file("svg"))}
              className={cx(BUTTON, "border-2 border-(--qr) text-(--qr-lit)")}
            >
              <Download aria-hidden className="size-4" />
              save as svg
            </button>
          </div>
          {code && (
            <p className="text-xs text-dim">
              or click the <span className="text-(--qr-lit)">QR</span> code to save it
            </p>
          )}
        </div>
      </div>

      <a
        href="https://github.com/vvhybe/qr-code-generator-mobile-app"
        target="_blank"
        rel="noopener noreferrer"
        className="text-xs text-dim underline-offset-2 hover:text-fg hover:underline"
      >
        it began as an android app ↗
      </a>
    </div>
  );
}
