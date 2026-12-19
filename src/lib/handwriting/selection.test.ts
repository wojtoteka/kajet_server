import { describe, expect, it } from "vitest";
import { packStrokePoint, type Page, type Stroke } from "../document";
import {
  CLIP_KEY,
  PASTE_STEP,
  PasteSpots,
  clipFor,
  freshIds,
  itemsOutline,
  landing,
  makeClip,
  onSheet,
  parseClip,
  pasteOffset,
  pickAll,
  pickInLasso,
  pickedCount,
  pickedItems,
  replaceItems,
  strokeInLasso,
  translateItems,
  withItems,
  withoutPicked,
} from "./selection";

function stroke(id: string, ...xy: number[]): Stroke {
  const points: number[] = [];
  for (let i = 0; i < xy.length; i += 2) points.push(...packStrokePoint(xy[i], xy[i + 1], i));
  return { id, color: 0, size: 2, tool: "pen", points };
}

const square = (l: number, t: number, r: number, b: number) => [l, t, r, t, r, b, l, b];

const page: Page = {
  id: "p",
  width: 595,
  height: 842,
  strokes: [stroke("w", 110, 110, 150, 150), stroke("pol", 180, 100, 300, 100), stroke("z", 500, 500, 520, 520)],
  shapes: [{ id: "f", kind: "rect", x: 120, y: 120, width: 40, height: 40, color: 0 }],
  texts: [{ id: "t", x: 400, y: 400, width: 100, height: 40, color: 0, text: "x" }],
  images: [{ id: "i", asset: "a.png", x: 130, y: 300, width: 40, height: 40 }],
};

describe("lasso", () => {
  it("kreska wchodzi, gdy 60% punktów leży w obrysie (jak w aplikacji)", () => {
    const polygon = square(100, 90, 240, 200);
    expect(strokeInLasso(page.strokes![0], polygon)).toBe(true);
    // Z trzech punktów kreski „pol" w obrysie leży jeden - za mało.
    const three = stroke("3", 180, 100, 300, 100, 400, 100);
    expect(strokeInLasso(three, polygon)).toBe(false);
    expect(strokeInLasso(three, square(100, 90, 320, 200))).toBe(true);
  });

  it("łapie kreski, kształty, pola i zdjęcia po środku", () => {
    const picked = pickInLasso(page, square(100, 90, 200, 360));
    expect(picked).toEqual({ strokes: ["w"], shapes: ["f"], texts: [], images: ["i"] });
    expect(pickedCount(pickAll(page))).toBe(6);
    expect(pickedCount(pickInLasso(page, [0, 0, 10, 10]))).toBe(0);
  });

  it("zaznaczenie pomija rzeczy skasowane w międzyczasie", () => {
    const picked = { strokes: ["w", "zniknęła"], shapes: [], texts: [], images: [] };
    expect(pickedItems(page, picked).strokes.map((s) => s.id)).toEqual(["w"]);
  });
});

describe("przesuwanie i obrys", () => {
  const items = pickedItems(page, { strokes: ["w"], shapes: ["f"], texts: [], images: ["i"] });

  it("obrys obejmuje grubość kresek", () => {
    expect(itemsOutline(items)).toEqual({ left: 109, top: 109, right: 170, bottom: 340 });
  });

  it("przesunięcie rusza punkty kresek, kształty i zdjęcia, nie rusza czasu ani nacisku", () => {
    const moved = translateItems(items, 10, -5);
    expect(moved.strokes[0].points.slice(0, 4)).toEqual([120, 105, 0, 0.5]);
    expect(moved.shapes[0]).toMatchObject({ x: 130, y: 115 });
    expect(moved.images[0]).toMatchObject({ x: 140, y: 295 });
  });

  it("zdjęcie z zaznaczenia i dołożenie na stronę, podmiana na miejscu", () => {
    const picked = { strokes: ["w"], shapes: ["f"], texts: [], images: [] };
    const without = withoutPicked(page, picked);
    expect(without.strokes!.map((s) => s.id)).toEqual(["pol", "z"]);
    expect(without.shapes).toEqual([]);
    const back = withItems(without, pickedItems(page, picked));
    expect(back.strokes!.map((s) => s.id)).toEqual(["pol", "z", "w"]);
    const swapped = replaceItems(page, translateItems(pickedItems(page, picked), 5, 5));
    expect(swapped.strokes!.map((s) => s.id)).toEqual(["w", "pol", "z"]);
    expect(swapped.strokes![0].points[0]).toBe(115);
  });

  it("świeże identyfikatory przy wklejaniu", () => {
    let n = 0;
    const copy = freshIds(items, () => `n${(n += 1)}`);
    expect(copy.strokes[0].id).toBe("n1");
    expect(copy.strokes[0].points).toEqual(items.strokes[0].points);
  });
});

describe("lądowanie na kartce (StrokePlacement z aplikacji)", () => {
  const sheets = [
    { width: 595, height: 842 },
    { width: 595, height: 842 },
  ];

  it("odcinek mieszczący się na kartce zostaje dosunięty, za długi przylega do początku", () => {
    expect(onSheet(-20, 80, -20, 595)).toBe(20);
    expect(onSheet(550, 650, 550, 595)).toBe(-55);
    expect(onSheet(-10, 700, -10, 595)).toBe(10);
  });

  it("zaznaczenie zostaje na swojej stronie, dosunięte do brzegu", () => {
    expect(landing({ left: 560, top: 100, right: 620, bottom: 160 }, 0, sheets, 24)).toEqual({ page: 0, dx: -25, dy: 0 });
  });

  it("środek za dolną krawędzią przenosi na następną stronę", () => {
    const result = landing({ left: 100, top: 840, right: 200, bottom: 900 }, 0, sheets, 24);
    expect(result.page).toBe(1);
    // 840 - (842 + 24) = -26 na stronie 2, dosunięte do 0.
    expect(result.dy).toBe(-840);
  });

  it("środek nad górną krawędzią przenosi na poprzednią", () => {
    const result = landing({ left: 100, top: -80, right: 200, bottom: -40 }, 1, sheets, 24);
    expect(result.page).toBe(0);
    expect(result.dy).toBe(842 + 24);
  });
});

describe("wklejanie", () => {
  it("środkiem w punkcie, w granicach kartki", () => {
    const box = { left: 0, top: 0, right: 100, bottom: 50 };
    expect(pasteOffset(box, 300, 400, { width: 595, height: 842 })).toEqual({ dx: 250, dy: 375 });
    expect(pasteOffset(box, 590, 840, { width: 595, height: 842 })).toEqual({ dx: 495, dy: 792 });
  });

  it("kolejne wklejenia w to samo miejsce odsuwają się o krok", () => {
    const spots = new PasteSpots();
    expect(spots.next("p", 100, 100)).toBe(0);
    expect(spots.next("p", 100, 100)).toBe(PASTE_STEP);
    expect(spots.next("p", 100, 100)).toBe(2 * PASTE_STEP);
    expect(spots.next("p", 300, 100)).toBe(0);
  });

  it("schowek trzyma rzeczy od (0, 0), a w innej notatce gubi zdjęcia", () => {
    const items = pickedItems(page, { strokes: ["w"], shapes: [], texts: [], images: ["i"] });
    const clip = makeClip(items, "notatka")!;
    expect(itemsOutline(clip.items)).toMatchObject({ left: 0, top: 0 });
    const read = parseClip(JSON.stringify(clip))!;
    expect(clipFor(read, "notatka").images).toHaveLength(1);
    expect(clipFor(read, "inna").images).toHaveLength(0);
    expect(parseClip("{zepsute")).toBeNull();
    expect(parseClip(JSON.stringify({ items: { strokes: [{ nie: "kreska" }] } }))).toBeNull();
    expect(CLIP_KEY).toBe("kajet-hw-clipboard");
  });
});
