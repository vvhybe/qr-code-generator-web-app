/*
 * A Wi-Fi network as a QR code: the WIFI: text that phone cameras read to offer joining it. Its fields
 * are T (the security), S (the network's name), P (its password), H (hidden), each ended by a semicolon,
 * and the whole by one more. A backslash escapes the characters the format uses for itself.
 */

/** WPA covers WPA, WPA2 and WPA3; nopass is an open network. */
export type Security = "WPA" | "WEP" | "nopass";

export type Wifi = { ssid: string; password: string; security: Security; hidden: boolean };

const escape = (value: string) => value.replace(/[\\;,:"]/g, (ch) => `\\${ch}`);

/** What the form still needs before a phone could join: the network's name first, then its password. */
export function wifiMissing(w: Wifi): "name" | "password" | null {
  if (!w.ssid) return "name";
  if (w.security !== "nopass" && !w.password) return "password";
  return null;
}

/** The text of the code, or null while the network can't be joined yet. */
export function wifiPayload(w: Wifi): string | null {
  if (wifiMissing(w)) return null;
  const fields = [`T:${w.security}`, `S:${escape(w.ssid)}`];
  if (w.security !== "nopass") fields.push(`P:${escape(w.password)}`);
  if (w.hidden) fields.push("H:true");
  return `WIFI:${fields.join(";")};;`;
}
