import { describe, expect, it } from "vitest";
import { wifiMissing, wifiPayload, type Wifi } from "./wifi";

const home: Wifi = { ssid: "home", password: "secret", security: "WPA", hidden: false };

describe("wifiPayload", () => {
  it("writes what a phone's camera reads to join a network", () => {
    expect(wifiPayload(home)).toBe("WIFI:T:WPA;S:home;P:secret;;");
    expect(wifiPayload({ ...home, security: "WEP" })).toBe("WIFI:T:WEP;S:home;P:secret;;");
  });

  it("leaves the password out of an open network", () => {
    expect(wifiPayload({ ...home, security: "nopass" })).toBe("WIFI:T:nopass;S:home;;");
  });

  it("says when the network is hidden", () => {
    expect(wifiPayload({ ...home, hidden: true })).toBe("WIFI:T:WPA;S:home;P:secret;H:true;;");
  });

  it("escapes the characters the format uses for itself", () => {
    // String.raw: every backslash below is one in the payload
    expect(wifiPayload({ ...home, ssid: 'my;net,work:"x"\\', password: "a;b" })).toBe(
      String.raw`WIFI:T:WPA;S:my\;net\,work\:\"x\"\\;P:a\;b;;`,
    );
  });

  it("keeps spaces and other letters as they are", () => {
    expect(wifiPayload({ ...home, ssid: "chez nous é" })).toBe("WIFI:T:WPA;S:chez nous é;P:secret;;");
  });

  it("makes nothing until the network can be joined", () => {
    expect(wifiPayload({ ...home, ssid: "" })).toBeNull();
    expect(wifiPayload({ ...home, password: "" })).toBeNull();
  });
});

describe("wifiMissing", () => {
  it("names what's missing first: the network, then its password", () => {
    expect(wifiMissing({ ...home, ssid: "", password: "" })).toBe("name");
    expect(wifiMissing({ ...home, password: "" })).toBe("password");
    expect(wifiMissing({ ...home, security: "nopass", password: "" })).toBeNull();
    expect(wifiMissing(home)).toBeNull();
  });
});
