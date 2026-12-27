import { describe, expect, it } from "vitest";
import { pageFromParam, pagerItems } from "./pager";

describe("numery stron pod spisem", () => {
  it("kilka stron - wszystkie numery", () => {
    expect(pagerItems(1, 1)).toEqual([1]);
    expect(pagerItems(2, 5)).toEqual([1, 2, 3, 4, 5]);
  });

  it("2000 notatek po 100 - początek, okolica bieżącej i koniec", () => {
    expect(pagerItems(1, 20)).toEqual([1, 2, 3, "gap", 20]);
    expect(pagerItems(10, 20)).toEqual([1, "gap", 8, 9, 10, 11, 12, "gap", 20]);
    expect(pagerItems(20, 20)).toEqual([1, "gap", 18, 19, 20]);
  });

  it("jeden pominięty numer stoi zamiast przerwy", () => {
    // Między 1 a 3 brakuje tylko 2 - „…" zajęłoby tyle samo miejsca.
    expect(pagerItems(5, 10)).toEqual([1, 2, 3, 4, 5, 6, 7, "gap", 10]);
    expect(pagerItems(6, 9)).toEqual([1, "gap", 4, 5, 6, 7, 8, 9]);
  });

  it("strona spoza zakresu przycina się do istniejących", () => {
    expect(pagerItems(50, 3)).toEqual([1, 2, 3]);
    expect(pagerItems(0, 3)).toEqual([1, 2, 3]);
  });

  it("numer z adresu", () => {
    expect(pageFromParam(undefined)).toBe(1);
    expect(pageFromParam("3")).toBe(3);
    expect(pageFromParam("2.7")).toBe(2);
    expect(pageFromParam("-4")).toBe(1);
    expect(pageFromParam("abc")).toBe(1);
  });
});
