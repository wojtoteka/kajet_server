import { afterEach, describe, expect, it, vi } from "vitest";
import { returnWithoutCode } from "./google-return";

const RETURN = "https://kajet.test/api/auth/callback/google";

afterEach(() => vi.restoreAllMocks());

describe("returnWithoutCode", () => {
  it("wejście bez parametrów i rezygnacja to przerwane logowanie, bez wpisu w dzienniku", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(returnWithoutCode(RETURN)).toBe("/signin?error=Callback");
    expect(returnWithoutCode(`${RETURN}?error=access_denied`)).toBe("/signin?error=Callback");
    expect(warn).not.toHaveBeenCalled();
  });

  it("inny błąd Google zostawia jedną linijkę w dzienniku", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(returnWithoutCode(`${RETURN}?error=server_error%0Afałszywy+wpis`)).toBe(
      "/signin?error=OAuthCallback",
    );
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0].join(" ")).not.toContain("\n");
  });

  it("odpowiedź z kodem zostaje dla Auth.js, także ta bez iss", () => {
    expect(returnWithoutCode(`${RETURN}?code=abc&iss=https%3A%2F%2Faccounts.google.com`)).toBeNull();
    expect(returnWithoutCode(`${RETURN}?code=abc`)).toBeNull();
  });

  it("nie rusza reszty adresów Auth.js", () => {
    expect(returnWithoutCode("https://kajet.test/api/auth/session")).toBeNull();
    expect(returnWithoutCode("https://kajet.test/api/auth/callback/credentials")).toBeNull();
  });
});
