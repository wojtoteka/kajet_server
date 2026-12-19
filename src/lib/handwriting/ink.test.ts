import { describe, expect, it } from "vitest";
import {
  pressureOutlinePath,
  pressureWidth,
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
    expect(strokeLook({ ...base, tool: "pen", input: "mouse" })).toEqual({ width: 2, cap: "round", highlighter: false, pressure: false });
    // Nieznane narzędzie z przyszłej aplikacji rysuje się jak pióro.
    expect(strokeLook({ ...base, tool: "laser" }).dash).toBeUndefined();
    expect(strokeLook({ ...base, tool: "fineliner", input: "stylus" }).pressure).toBeUndefined();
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

describe("nacisk rysika (pressurePen z aplikacji)", () => {
  const base = { id: "k", color: 0, size: 2, points: [] };

  it("grubość idzie za naciskiem tylko dla pióra z rysika", () => {
    expect(strokeLook({ ...base, tool: "pen", input: "stylus" }).pressure).toBe(true);
    // Bez pola input aplikacja przyjmuje rysik.
    expect(strokeLook({ ...base, tool: "pen" }).pressure).toBe(true);
    expect(strokeLook({ ...base, tool: "pen", input: "finger" }).pressure).toBe(false);
    expect(strokeLook({ ...base, tool: "fineliner", input: "stylus" }).pressure).toBeUndefined();
  });

  it("lekki dotyk cienko, mocny grubo, w granicach", () => {
    expect(pressureWidth(10, 0)).toBeCloseTo(4.5, 6);
    expect(pressureWidth(10, 0.73)).toBeCloseTo(9.975, 6);
    expect(pressureWidth(10, 1)).toBe(12);
    expect(pressureWidth(10, Number.NaN)).toBeCloseTo(8.25, 6);
    expect(pressureWidth(10, 0.4)).toBeLessThan(pressureWidth(10, 0.8));
  });

  it("obrys: zamknięta ścieżka z okrągłymi końcami, kropka to koło", () => {
    const points = [10, 10, 0, 0.2, -1, -1, 30, 10, 8, 0.6, -1, -1, 50, 12, 16, 0.9, -1, -1];
    const path = pressureOutlinePath(points, 4);
    expect(path.startsWith("M ")).toBe(true);
    expect(path.endsWith(" Z")).toBe(true);
    expect(path.match(/ A /g)).toHaveLength(2);
    expect(pressureOutlinePath([5, 5, 0, 0.5, -1, -1], 4)).toMatch(/^M .* a .* a .* Z$/);
    expect(pressureOutlinePath([], 4)).toBe("");
  });

  it("obrys leży po obu stronach kreski, szerszy przy mocniejszym nacisku", () => {
    const light = pressureOutlinePath([0, 0, 0, 0.1, -1, -1, 100, 0, 8, 0.1, -1, -1], 10);
    const heavy = pressureOutlinePath([0, 0, 0, 1, -1, -1, 100, 0, 8, 1, -1, -1], 10);
    const spread = (path: string) => {
      const ys = [...path.matchAll(/[ML] (-?[\d.]+) (-?[\d.]+)/g)].map((m) => Number(m[2]));
      return Math.max(...ys) - Math.min(...ys);
    };
    expect(spread(heavy)).toBeGreaterThan(spread(light));
    expect(spread(heavy)).toBeCloseTo(12, 0);
  });
});
