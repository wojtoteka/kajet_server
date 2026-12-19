import { describe, expect, it } from "vitest";
import { packStrokePoint, type Page, type Stroke } from "../document";
import {
  buildHandwritingNoteContent,
  parseExistingHandwritingDocument,
  preservePageDimensions,
} from "../handwriting-note";
import {
  A4_HEIGHT,
  GROW_THRESHOLD,
  HIDDEN_INK_MARGIN,
  MAX_PAGE_HEIGHT,
  PAGE_GAP,
  SCROLL_STEP,
  edgeExit,
  edgePoint,
  fitHeightsToContent,
  grownPages,
  heightShowingContent,
  insidePage,
  pageContentBottom,
  pageTops,
} from "./pages";

function stroke(id: string, ...xy: number[]): Stroke {
  const points: number[] = [];
  for (let i = 0; i < xy.length; i += 2) points.push(...packStrokePoint(xy[i], xy[i + 1], i * 4));
  return { id, color: -14474979, size: 2, tool: "pen", input: "mouse", points };
}

function page(id: string, height = A4_HEIGHT, strokes: Stroke[] = []): Page {
  return { id, width: 595, height, strokes, shapes: [], texts: [], images: [] };
}

describe("dół zawartości strony", () => {
  it("pusta strona nie ma dołu", () => {
    expect(pageContentBottom(page("a"))).toBe(Number.NEGATIVE_INFINITY);
  });

  it("liczy kreski, kształty, zdjęcia i pola tekstowe", () => {
    const sheet = page("a", A4_HEIGHT, [stroke("k", 10, 100, 20, 300)]);
    expect(pageContentBottom(sheet)).toBe(300);
    sheet.images = [{ id: "i", asset: "a.png", x: 0, y: 350, width: 10, height: 50 }];
    expect(pageContentBottom(sheet)).toBe(400);
    sheet.texts = [{ id: "t", x: 0, y: 420, width: 100, height: 44, color: 0 }];
    expect(pageContentBottom(sheet)).toBe(464);
    sheet.shapes = [
      { id: "s", kind: "rect", x: 0, y: 500, width: 20, height: 30, color: 0 },
    ];
    expect(pageContentBottom(sheet)).toBeGreaterThanOrEqual(530);
  });
});

describe("wzrost kartki jak w aplikacji", () => {
  it("nic się nie dzieje, dopóki pismo jest daleko od dołu", () => {
    const pages = [page("a", A4_HEIGHT, [stroke("k", 10, 100, 10, 200)])];
    expect(grownPages(pages, 0, "a4")).toBe(pages);
  });

  it("A4: pismo przy dolnej krawędzi ostatniej strony dokłada nową stronę", () => {
    const pages = [page("a", A4_HEIGHT, [stroke("k", 10, 100, 10, A4_HEIGHT - GROW_THRESHOLD + 5)])];
    const grown = grownPages(pages, 0, "a4");
    expect(grown).toHaveLength(2);
    expect(grown[0]).toBe(pages[0]);
    expect(grown[1].width).toBe(595);
    expect(grown[1].height).toBe(A4_HEIGHT);
    expect(grown[1].strokes).toEqual([]);
    expect(grown[1].id).not.toBe("a");
  });

  it("A4: przy dolnej krawędzi strony, która nie jest ostatnia, nic nie dochodzi", () => {
    const pages = [page("a", A4_HEIGHT, [stroke("k", 10, 800, 10, 830)]), page("b")];
    expect(grownPages(pages, 0, "a4")).toBe(pages);
  });

  it("długa strona wydłuża się o krok i ta wysokość zostaje w stronie", () => {
    const pages = [page("a", 1684, [stroke("k", 10, 1600, 10, 1650)])];
    const grown = grownPages(pages, 0, "scroll");
    expect(grown).toHaveLength(1);
    expect(grown[0].height).toBe(1684 + SCROLL_STEP);
    expect(grown[0].strokes).toBe(pages[0].strokes);
  });
});

describe("atrament pod krawędzią", () => {
  it("strona sięga do dołu zawartości z zapasem", () => {
    const sheet = page("a", A4_HEIGHT, [stroke("k", 10, 100, 10, 1000)]);
    expect(heightShowingContent(sheet)).toBe(1000 + HIDDEN_INK_MARGIN);
  });

  it("kreska ucięta dokładnie na brzegu niczego nie wydłuża", () => {
    const sheet = page("a", A4_HEIGHT, [stroke("k", 10, 700, 10, A4_HEIGHT)]);
    expect(heightShowingContent(sheet)).toBe(A4_HEIGHT);
  });

  it("strona bez wystającej zawartości zostaje bez zmian", () => {
    const pages = [page("a", A4_HEIGHT, [stroke("k", 10, 100, 10, 200)])];
    expect(fitHeightsToContent(pages)).toBe(pages);
  });

  it("naprawia tylko strony, którym coś wystaje", () => {
    const pages = [page("a", A4_HEIGHT, [stroke("k", 10, 100, 10, 900)]), page("b")];
    const fixed = fitHeightsToContent(pages);
    expect(fixed[0].height).toBe(900 + HIDDEN_INK_MARGIN);
    expect(fixed[1]).toBe(pages[1]);
  });

  it("nie rośnie w nieskończoność od liczby z kosmosu", () => {
    const sheet = page("a", A4_HEIGHT, [stroke("k", 10, 100, 10, 1e12)]);
    expect(heightShowingContent(sheet)).toBe(MAX_PAGE_HEIGHT);
  });
});

describe("brzeg kartki (PageEdge z aplikacji)", () => {
  const width = 595;
  const height = 842;

  it("punkt na brzegu leży na kartce", () => {
    expect(insidePage(0, 0, width, height)).toBe(true);
    expect(insidePage(width, height, width, height)).toBe(true);
    expect(insidePage(-1, 10, width, height)).toBe(false);
    expect(insidePage(10, height + 1, width, height)).toBe(false);
  });

  it("odcinek wychodzi bokiem i dołem w dobrym miejscu", () => {
    expect(edgeExit(500, 400, 700, 400, width, height)).toBeCloseTo(0.475, 4);
    expect(edgeExit(20, 100, -60, 100, width, height)).toBeCloseTo(0.25, 4);
    expect(edgeExit(300, 780, 300, 820, width, height)).toBe(1);
    expect(edgeExit(300, 822, 300, 862, width, height)).toBeCloseTo(0.5, 4);
  });

  it("punkt wyjścia leży dokładnie na brzegu", () => {
    expect(edgePoint({ x: 300, y: 822 }, { x: 300, y: 862 }, width, height)).toEqual({
      x: 300,
      y: 842,
    });
    expect(edgePoint({ x: 10, y: 10 }, { x: -10, y: 30 }, width, height)).toEqual({ x: 0, y: 20 });
  });
});

describe("strony jedna pod drugą", () => {
  it("każda kolejna strona zaczyna się pod poprzednią, z odstępem", () => {
    expect(pageTops([page("a"), page("b", 1684), page("c")])).toEqual([
      0,
      A4_HEIGHT + PAGE_GAP,
      A4_HEIGHT + PAGE_GAP + 1684 + PAGE_GAP,
    ]);
  });
});

describe("zapis kartki ze strony www", () => {
  const existing = parseExistingHandwritingDocument(
    JSON.stringify({
      id: "n",
      kind: "handwritten",
      handwriting: { pageMode: "scroll", background: "lined", pages: [page("a", 1684)] },
    }),
  );

  it("wydłużona długa strona zostaje wydłużona", () => {
    const sent = [page("a", 1684 + SCROLL_STEP)];
    expect(preservePageDimensions(sent, existing)[0].height).toBe(1684 + SCROLL_STEP);
  });

  it("szerokości nie zmienia, a wysokości nie zmniejsza", () => {
    const sent = [{ ...page("a", 400), width: 1200 }];
    const [saved] = preservePageDimensions(sent, existing);
    expect(saved.width).toBe(595);
    expect(saved.height).toBe(1684);
  });

  it("wysokość z kosmosu nie przechodzi", () => {
    const sent = [page("a", Number.MAX_VALUE)];
    expect(preservePageDimensions(sent, existing)[0].height).toBe(1684);
    const fresh = preservePageDimensions([{ ...page("x", -5), width: Number.NaN }], existing)[0];
    expect(fresh.width).toBe(595);
    expect(fresh.height).toBe(A4_HEIGHT);
  });

  it("atrament wysłany pod krawędź wydłuża stronę, żeby tablet go pokazał", () => {
    const content = buildHandwritingNoteContent({
      id: "n",
      title: "x",
      pages: [page("a", 1684, [stroke("k", 10, 1500, 10, 2000)])],
      existing,
    });
    const saved = JSON.parse(content).handwriting.pages[0];
    expect(saved.height).toBe(2000 + HIDDEN_INK_MARGIN);
  });
});
