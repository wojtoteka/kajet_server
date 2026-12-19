import { describe, expect, it } from "vitest";
import {
  DEFAULT_PEN_PREFS,
  ERASER_RADII,
  PEN_WIDTHS,
  PENCIL_OPACITY,
  parsePenPrefs,
  stepIn,
  strokeLook,
} from "./ink";

describe("wygląd kreski według narzędzia z aplikacji", () => {
  const base = { id: "k", color: 0, size: 2, points: [] };
  it("przerywana ma kreski, ołówek jest lżejszy, zakreślacz miesza barwy", () => {
    expect(strokeLook({ ...base, tool: "dashed" }).dash).toBe("6 4.8");
    expect(strokeLook({ ...base, tool: "pencil" }).opacity).toBe(PENCIL_OPACITY);
    expect(strokeLook({ ...base, tool: "highlighter" }).highlighter).toBe(true);
    expect(strokeLook({ ...base, tool: "pen" })).toEqual({ width: 2, cap: "round", highlighter: false });
    // Nieznane narzędzie z przyszłej aplikacji rysuje się jak pióro.
    expect(strokeLook({ ...base, tool: "laser" }).dash).toBeUndefined();
  });
});

describe("zapamiętany pisak", () => {
  it("bez wpisu albo z zepsutym wpisem - wartości domyślne", () => {
    expect(parsePenPrefs(null)).toEqual(DEFAULT_PEN_PREFS);
    expect(parsePenPrefs("{zepsute")).toEqual(DEFAULT_PEN_PREFS);
    expect(parsePenPrefs("[1,2]")).toEqual(DEFAULT_PEN_PREFS);
  });

  it("przyjmuje tylko wartości ze spisów aplikacji", () => {
    const prefs = parsePenPrefs(
      JSON.stringify({ penKind: "pencil", penWidth: 5, highlighterWidth: 99, eraserRadius: 20, eraserWhole: true }),
    );
    expect(prefs).toEqual({ penKind: "pencil", penWidth: 5, highlighterWidth: 16, eraserRadius: 20, eraserWhole: true });
    expect(parsePenPrefs(JSON.stringify({ penKind: "laser" })).penKind).toBe("pen");
  });
});

describe("krok grubości", () => {
  it("chodzi po spisie i nie wychodzi poza niego", () => {
    expect(stepIn(PEN_WIDTHS, 2, 1)).toBe(3.2);
    expect(stepIn(PEN_WIDTHS, 2, -1)).toBe(1.2);
    expect(stepIn(PEN_WIDTHS, 12, 1)).toBe(12);
    expect(stepIn(PEN_WIDTHS, 0.6, -1)).toBe(0.6);
    // Grubość spoza spisu (np. dawne 2.4) idzie do sąsiada w tę stronę.
    expect(stepIn(PEN_WIDTHS, 2.4, 1)).toBe(3.2);
    expect(stepIn(PEN_WIDTHS, 2.4, -1)).toBe(2);
    expect(stepIn(ERASER_RADII, 12, 1)).toBe(20);
  });
});
