import { describe, expect, it } from "vitest";
import type { Page } from "../document";
import { A4_HEIGHT, PAGE_GAP } from "./pages";
import {
  DESK_MARGIN,
  FIT_ZOOM_LIMIT,
  MAX_ZOOM,
  SCREEN_FIT,
  MIN_ZOOM,
  clampView,
  currentPage,
  deskLayout,
  fitWidthView,
  fitWidthZoom,
  frameToDesk,
  pageAtDeskY,
  viewShowingPage,
  wheelZoomFactor,
  zoomAround,
} from "./view";

const sheet = (id: string, width = 595, height = A4_HEIGHT): Page => ({ id, width, height });

describe("pulpit z kartkami", () => {
  it("strony leżą jedna pod drugą, węższa na środku", () => {
    const layout = deskLayout([sheet("a"), sheet("b", 400, 600)]);
    expect(layout.width).toBe(595);
    expect(layout.pages[1]).toEqual({ left: 97.5, top: A4_HEIGHT + PAGE_GAP, width: 400, height: 600 });
    expect(layout.height).toBe(A4_HEIGHT + PAGE_GAP + 600);
  });

  it("strona pod punktem: odstęp dzieli się po połowie", () => {
    const layout = deskLayout([sheet("a"), sheet("b")]);
    expect(pageAtDeskY(layout, 10)).toBe(0);
    expect(pageAtDeskY(layout, A4_HEIGHT + PAGE_GAP / 2 - 1)).toBe(0);
    expect(pageAtDeskY(layout, A4_HEIGHT + PAGE_GAP / 2 + 1)).toBe(1);
    expect(pageAtDeskY(layout, 99999)).toBe(1);
    expect(pageAtDeskY(layout, -50)).toBe(0);
  });
});

describe("przybliżenie", () => {
  const layout = deskLayout([sheet("a"), sheet("b")]);

  it("dopasowanie do szerokości zostawia margines i ma sufit", () => {
    expect(fitWidthZoom(layout, 595 + 2 * DESK_MARGIN)).toBeCloseTo(1, 6);
    expect(fitWidthZoom(layout, 10_000)).toBe(FIT_ZOOM_LIMIT);
    const view = fitWidthView(layout, 595 + 2 * DESK_MARGIN, 1);
    expect(view.x).toBeCloseTo(DESK_MARGIN, 6);
    expect(view.y).toBeCloseTo(DESK_MARGIN - (A4_HEIGHT + PAGE_GAP), 6);
  });

  it("na pełnym ekranie kartka zajmuje całą szerokość, bez sufitu", () => {
    expect(fitWidthZoom(layout, 1920, SCREEN_FIT)).toBeCloseTo(1920 / 595, 6);
    expect(fitWidthZoom(layout, 1920)).toBe(FIT_ZOOM_LIMIT);
    const view = fitWidthView(layout, 1920, 0, SCREEN_FIT);
    expect(view.x).toBeCloseTo(0, 6);
    // Kartka na całą szerokość stoi w ramce bez przesuwania w bok.
    expect(clampView({ ...view, x: 300 }, layout, 1920, 1000).x).toBeCloseTo(0, 6);
  });

  it("przybliżenie wokół punktu trzyma ten punkt w miejscu", () => {
    const view = { x: 30, y: -200, zoom: 1.3 };
    const before = frameToDesk(view, 400, 300);
    const after = zoomAround(view, 1.7, 400, 300);
    const still = frameToDesk(after, 400, 300);
    expect(still.x).toBeCloseTo(before.x, 6);
    expect(still.y).toBeCloseTo(before.y, 6);
    expect(after.zoom).toBeCloseTo(1.3 * 1.7, 6);
  });

  it("nie wychodzi poza granice aplikacji", () => {
    expect(zoomAround({ x: 0, y: 0, zoom: 7 }, 10, 0, 0).zoom).toBe(MAX_ZOOM);
    expect(zoomAround({ x: 0, y: 0, zoom: 0.3 }, 0.1, 0, 0).zoom).toBe(MIN_ZOOM);
  });

  it("ząbek kółka to około 10%, gest gładzika drobniej, w obie strony tak samo", () => {
    expect(wheelZoomFactor(100, 0)).toBeCloseTo(1 / 1.1, 6);
    expect(wheelZoomFactor(-100, 0)).toBeCloseTo(1.1, 6);
    expect(wheelZoomFactor(3, 1)).toBeCloseTo(wheelZoomFactor(48, 0), 6);
    expect(wheelZoomFactor(4, 0)).toBeGreaterThan(0.99);
  });
});

describe("granice przesuwania", () => {
  const layout = deskLayout([sheet("a"), sheet("b")]);

  it("wąska kartka stoi na środku ramki", () => {
    const view = clampView({ x: -500, y: 0, zoom: 1 }, layout, 1200, 800);
    expect(view.x).toBe((1200 - 595) / 2);
  });

  it("szeroka kartka nie odjeżdża dalej niż na margines", () => {
    const left = clampView({ x: 400, y: 0, zoom: 3 }, layout, 1000, 800);
    expect(left.x).toBe(DESK_MARGIN);
    const right = clampView({ x: -9999, y: 0, zoom: 3 }, layout, 1000, 800);
    expect(right.x).toBe(1000 - 595 * 3 - DESK_MARGIN);
  });

  it("w pionie zostaje co najmniej pół ramki z kartką", () => {
    const top = clampView({ x: 0, y: 5000, zoom: 1 }, layout, 1000, 800);
    expect(top.y).toBe(400);
    const bottom = clampView({ x: 0, y: -99999, zoom: 1 }, layout, 1000, 800);
    expect(bottom.y).toBe(800 - 400 - layout.height);
  });

  it("na pełnym ekranie kartka jeździ też w bok, aż brzeg dojdzie do połowy ekranu", () => {
    // Kartka na całą szerokość: bez trybu swobodnego nie ruszy się w bok.
    const zoom = 1920 / 595;
    expect(clampView({ x: 300, y: 0, zoom }, layout, 1920, 1000).x).toBeCloseTo(0, 6);
    expect(clampView({ x: 300, y: 0, zoom }, layout, 1920, 1000, true).x).toBe(300);
    expect(clampView({ x: -300, y: 0, zoom }, layout, 1920, 1000, true).x).toBe(-300);
    // Dalej nie: lewy brzeg najwyżej na środku, prawy najwyżej na środku.
    expect(clampView({ x: 5000, y: 0, zoom }, layout, 1920, 1000, true).x).toBe(960);
    expect(clampView({ x: -9999, y: 0, zoom }, layout, 1920, 1000, true).x).toBeCloseTo(960 - 595 * zoom, 6);
    // Wąska kartka też nie wraca sama na środek.
    expect(clampView({ x: 40, y: 0, zoom: 1 }, layout, 1200, 800, true).x).toBe(40);
    // Pion bez zmian.
    expect(clampView({ x: 0, y: 5000, zoom: 1 }, layout, 1000, 800, true).y).toBe(400);
  });
});

describe("bieżąca strona", () => {
  const layout = deskLayout([sheet("a"), sheet("b"), sheet("c")]);

  it("to ta, która zajmuje środek ramki", () => {
    const view = viewShowingPage({ x: 0, y: 0, zoom: 1 }, layout, 2);
    expect(currentPage(view, layout, 800)).toBe(2);
    expect(currentPage({ x: 0, y: DESK_MARGIN, zoom: 1 }, layout, 800)).toBe(0);
  });
});
