import { describe, expect, it } from "vitest";
import { appSafeDocument, documentKind } from "./app-safe-document";

const stroke = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  tool: "pen",
  color: -14474979,
  size: 2,
  input: "stylus",
  points: [1, 2, 0, 0.5, -1, -1],
  ...extra,
});

const doc = (pages: unknown[], extra: Record<string, unknown> = {}) => ({
  format: 1,
  id: "n1",
  kind: "handwritten",
  title: "T",
  createdAt: 1,
  updatedAt: 2,
  handwriting: { pageMode: "a4", background: "lined", pages },
  ...extra,
});

describe("treść, którą aplikacja odczyta", () => {
  it("poprawny dokument przechodzi bez zmian", () => {
    const good = doc([{ id: "p", width: 595, height: 842, strokes: [stroke("k")] }]);
    expect(appSafeDocument(good, null, "handwritten")).toEqual(good);
  });

  it("nieznane wartości wracają do znanych, złe liczby do domyślnych", () => {
    const bad = doc([
      {
        id: "p",
        width: "szeroko",
        background: "cegła",
        strokes: [
          stroke("k1", { tool: "laser", input: "nos", color: 1.5, size: null }),
          stroke("k2", { points: [1, 2, 0, 0.5, -1, -1, 3, "x", 0, 0.5, -1, -1, 5] }),
        ],
        texts: [{ id: "t", x: 1, y: 2, width: 10, height: 10, color: 4294967295, font: "comic", align: "justify", bold: "tak" }],
        shapes: [{ id: "f", kind: "heart", x: 1, y: 1, width: 5, height: 5, color: 0 }],
      },
    ]);
    const clean = appSafeDocument(bad, null, "handwritten") as any;
    const page = clean.handwriting.pages[0];
    expect(page.width).toBeUndefined();
    expect(page.background).toBeUndefined();
    expect(page.strokes[0]).toMatchObject({ tool: "pen", input: "stylus", color: -14474979, size: 2 });
    // Niepełny punkt i napis w liczbach - zostają same pełne punkty.
    expect(page.strokes[1].points.length % 6).toBe(0);
    expect(page.strokes[1].points).toHaveLength(6);
    expect(page.texts[0]).toMatchObject({ color: -14474979 });
    expect(page.texts[0].font).toBeUndefined();
    expect(page.texts[0].align).toBeUndefined();
    expect(page.texts[0].bold).toBeUndefined();
    expect(page.shapes[0].kind).toBe("rect");
  });

  it("liczba za duża dla Float aplikacji nie przechodzi, także w punktach", () => {
    const clean = appSafeDocument(
      doc([{ id: "p", width: 1e40, strokes: [stroke("k", { points: [1, 2, 0, 0.5, -1, -1, 1e40, 2, 0, 0.5, -1, -1] })] }]),
      null,
      "handwritten",
    ) as any;
    expect(clean.handwriting.pages[0].width).toBeUndefined();
    expect(clean.handwriting.pages[0].strokes[0].points).toEqual([1, 2, 0, 0.5, -1, -1]);
  });

  it("urwany punkt kreski zostaje obcięty", () => {
    const clean = appSafeDocument(doc([{ id: "p", strokes: [stroke("k", { points: [1, 2, 3] })] }]), null, "handwritten") as any;
    expect(clean.handwriting.pages[0].strokes[0].points).toEqual([]);
  });

  it("rzeczy bez wymaganych pól wypadają, powtórzone id też", () => {
    const bad = doc([
      { id: "p", strokes: [stroke("k"), stroke("k"), { tool: "pen" }, "napis", null], images: [{ id: "i", x: 1 }] },
      { strony: "bez id" },
    ]);
    const clean = appSafeDocument(bad, null, "handwritten") as any;
    expect(clean.handwriting.pages).toHaveLength(1);
    expect(clean.handwriting.pages[0].strokes.map((s: any) => s.id)).toEqual(["k"]);
    expect(clean.handwriting.pages[0].images).toEqual([]);
  });

  it("rodzaj, identyfikator i wersja formatu zostają z bazy i poprzedniej wersji", () => {
    const previous = doc([]);
    const attack = { ...doc([]), kind: "laser", id: "inna", format: 99, title: 5, createdAt: 1.5, tags: "x", favorite: "tak" };
    const clean = appSafeDocument(attack, previous, "handwritten") as any;
    expect(clean.kind).toBe("handwritten");
    expect(clean.id).toBe("n1");
    expect(clean.format).toBe(1);
    expect(clean.title).toBe("");
    expect(clean.createdAt).toBe(0);
    expect(clean.tags).toBeUndefined();
    expect(clean.favorite).toBeUndefined();
  });

  it("wymagane listy i wyliczenia dostają wartości zastępcze", () => {
    const clean = appSafeDocument({ id: "n1", handwriting: { pageMode: "spirala" } }, null, "handwritten") as any;
    expect(clean.handwriting).toEqual({ pageMode: "a4", background: "lined", pages: [] });
    expect(clean.title).toBe("");
  });

  it("niezmienione rzeczy z nowszej aplikacji przechodzą bez zmian, zmienione nie", () => {
    const future = stroke("stara", { tool: "pędzel-z-przyszłości" });
    const previous = doc([{ id: "p", strokes: [future] }]);
    const next = doc([{ id: "p", strokes: [future, stroke("nowa", { tool: "pędzel-z-przyszłości" })] }]);
    const clean = appSafeDocument(next, previous, "handwritten") as any;
    expect(clean.handwriting.pages[0].strokes[0].tool).toBe("pędzel-z-przyszłości");
    expect(clean.handwriting.pages[0].strokes[1].tool).toBe("pen");
  });

  it("mapa myśli i tekst też idą przez model aplikacji", () => {
    const mind = appSafeDocument(
      { id: "m", mindMap: { nodes: [{ id: "a", x: 1, y: 2, shape: "chmurka", ink: [stroke("k", { tool: "x" })] }, { id: "b" }], edges: [{ id: "e", fromId: "a" }], zoom: "duży" } },
      null,
      "mindmap",
    ) as any;
    expect(mind.mindMap.nodes).toHaveLength(1);
    expect(mind.mindMap.nodes[0].shape).toBeUndefined();
    expect(mind.mindMap.nodes[0].ink[0].tool).toBe("pen");
    expect(mind.mindMap.edges).toEqual([]);
    expect(mind.mindMap.zoom).toBeUndefined();
    const text = appSafeDocument({ id: "t", text: { markdown: 5, font: "comic", drawings: [{ asset: "a" }] } }, null, "text") as any;
    expect(text.text).toEqual({ drawings: [] });
  });

  it("rodzaje z bazy", () => {
    expect(documentKind("HANDWRITTEN")).toBe("handwritten");
    expect(documentKind("CODE")).toBeNull();
    expect(appSafeDocument("napis", null, "text")).toBeNull();
  });
});
