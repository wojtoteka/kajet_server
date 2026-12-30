import { describe, expect, it } from "vitest";
import { handledByAuth } from "./auth-routes";

const at = (path: string) => `https://kajet.test/api/auth/${path}`;

describe("handledByAuth", () => {
  it("odrzuca pliki, których szukają boty", () => {
    for (const path of [
      ".env",
      ".git/config",
      "appsettings.json",
      "config.js",
      "config.json",
      "env.js",
      "runtime-config.json",
    ]) {
      expect(handledByAuth("GET", at(path)), path).toBe(false);
      expect(handledByAuth("POST", at(path)), path).toBe(false);
    }
  });

  it("odrzuca GET na adresy, które przyjmują tylko formularz", () => {
    expect(handledByAuth("GET", at("signin/google"))).toBe(false);
    expect(handledByAuth("GET", at("callback/credentials"))).toBe(false);
    expect(handledByAuth("POST", at("signin/google"))).toBe(true);
    expect(handledByAuth("POST", at("callback/credentials"))).toBe(true);
  });

  it("odrzuca nieznanych dostawców i metody spoza GET i POST", () => {
    expect(handledByAuth("GET", at("callback"))).toBe(false);
    expect(handledByAuth("GET", at("callback/github"))).toBe(false);
    expect(handledByAuth("GET", at("session/cokolwiek"))).toBe(false);
    expect(handledByAuth("HEAD", at("session"))).toBe(false);
  });

  it("przepuszcza powrót z Google i resztę prawdziwych adresów, z parametrami", () => {
    expect(handledByAuth("GET", at("callback/google?code=abc&state=x"))).toBe(true);
    for (const path of ["session", "csrf", "providers", "signin?callbackUrl=%2Flibrary", "signout", "error"]) {
      expect(handledByAuth("GET", at(path)), path).toBe(true);
    }
    for (const path of ["session", "signin", "signout"]) {
      expect(handledByAuth("POST", at(path)), path).toBe(true);
    }
  });
});
