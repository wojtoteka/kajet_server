import { describe, expect, it } from "vitest";
import type { Page, Stroke } from "../document";
import { EditHistory, applyChange, diffPages, emptyChange, joinChanges } from "./history";

const stroke = (id: string, x = 0): Stroke => ({ id, color: 0, size: 2, points: [x, 0, 0, 0.5, -1, -1] });
const page = (id: string, strokes: Stroke[] = [], extra: Partial<Page> = {}): Page => ({
  id,
  width: 595,
  height: 842,
  strokes,
  shapes: [],
  texts: [],
  images: [],
  ...extra,
});
const ids = (list: Page[]) => list.map((entry) => (entry.strokes ?? []).map((s) => s.id));

describe("różnica stron", () => {
  it("nic się nie zmieniło - pusta zmiana", () => {
    const pages = [page("a", [stroke("k")])];
    expect(emptyChange(diffPages(pages, pages))).toBe(true);
    // Kopia z edycji na żywo z tą samą treścią to też brak zmiany.
    expect(emptyChange(diffPages(pages, JSON.parse(JSON.stringify(pages))))).toBe(true);
  });

  it("zapisuje dołożone, zabrane i zmienione rzeczy", () => {
    const k1 = stroke("k1");
    const before = [page("a", [k1, stroke("k2")])];
    const after = [page("a", [{ ...k1, size: 9 }, stroke("k3")])];
    const change = diffPages(before, after);
    const kinds = change.items.map((edit) => `${edit.id}:${edit.before ? "b" : "-"}${edit.after ? "a" : "-"}`);
    expect(kinds.sort()).toEqual(["k1:ba", "k2:b-", "k3:-a"]);
  });
});

describe("cofnij i ponów", () => {
  it("cofnięcie kreski zdejmuje tylko ją, ponowienie kładzie z powrotem", () => {
    const before = [page("a", [stroke("k1")])];
    const after = [page("a", [stroke("k1"), stroke("k2")])];
    const change = diffPages(before, after);
    const undone = applyChange(after, change, "undo");
    expect(ids(undone)).toEqual([["k1"]]);
    expect(ids(applyChange(undone, change, "redo"))).toEqual([["k1", "k2"]]);
  });

  it("cofnięcie gumki przywraca zjedzone kreski na ich miejsce", () => {
    const before = [page("a", [stroke("k1"), stroke("k2"), stroke("k3")])];
    const after = [page("a", [stroke("k1"), stroke("k2a"), stroke("k2b"), stroke("k3")])];
    const change = diffPages(before, after);
    expect(ids(applyChange(after, change, "undo"))).toEqual([["k1", "k2", "k3"]]);
  });

  it("cudza kreska dorysowana w międzyczasie zostaje", () => {
    const before = [page("a", [stroke("k1")])];
    const after = [page("a", [stroke("k1"), stroke("moja")])];
    const change = diffPages(before, after);
    const withRemote = [page("a", [stroke("k1"), stroke("moja"), stroke("tablet")])];
    expect(ids(applyChange(withRemote, change, "undo"))).toEqual([["k1", "tablet"]]);
  });

  it("rzecz skasowana w międzyczasie przez kogoś innego nie wraca przy cofaniu dodania", () => {
    const before = [page("a")];
    const after = [page("a", [stroke("moja")])];
    const change = diffPages(before, after);
    expect(ids(applyChange([page("a")], change, "undo"))).toEqual([[]]);
  });

  it("cofnięcie przesunięcia przywraca stare położenie", () => {
    const shape = { id: "f", kind: "rect" as const, x: 10, y: 10, width: 50, height: 50, color: 0 };
    const before = [page("a", [], { shapes: [shape] })];
    const after = [page("a", [], { shapes: [{ ...shape, x: 200 }] })];
    const undone = applyChange(after, diffPages(before, after), "undo");
    expect(undone[0].shapes?.[0].x).toBe(10);
  });

  it("strona dołożona przy dolnej krawędzi znika przy cofnięciu, ale tylko pusta", () => {
    const before = [page("a")];
    const after = [page("a", [stroke("k")]), page("b")];
    const change = diffPages(before, after);
    expect(applyChange(after, change, "undo").map((entry) => entry.id)).toEqual(["a"]);
    const written = [page("a", [stroke("k")]), page("b", [stroke("tablet")])];
    expect(applyChange(written, change, "undo").map((entry) => entry.id)).toEqual(["a", "b"]);
  });

  it("cofnięcie usunięcia strony przywraca ją z treścią na tym samym miejscu", () => {
    const before = [page("a"), page("b", [stroke("k")]), page("c")];
    const after = [page("a"), page("c")];
    const change = diffPages(before, after);
    const undone = applyChange(after, change, "undo");
    expect(undone.map((entry) => entry.id)).toEqual(["a", "b", "c"]);
    expect(ids(undone)[1]).toEqual(["k"]);
    expect(applyChange(undone, change, "redo").map((entry) => entry.id)).toEqual(["a", "c"]);
  });

  it("wysokość strony nie jest cofana - strona tylko rośnie", () => {
    const before = [page("a")];
    const after = [page("a", [stroke("k")], { height: 1684 })];
    const undone = applyChange(after, diffPages(before, after), "undo");
    expect(undone[0].height).toBe(1684);
    expect(ids(undone)).toEqual([[]]);
  });

  it("złączone zmiany cofają się razem", () => {
    const a = [page("a")];
    const b = [page("a", [stroke("k1")])];
    const c = [page("a", [stroke("k1"), stroke("k2")])];
    const both = joinChanges(diffPages(a, b), diffPages(b, c));
    expect(ids(applyChange(c, both, "undo"))).toEqual([[]]);
  });
});

describe("spis historii", () => {
  it("ponów znika po nowej zmianie, a limit obcina najstarsze", () => {
    const history = new EditHistory(2);
    const change = (id: string) => diffPages([page("a")], [page("a", [stroke(id)])]);
    history.record(change("1"));
    history.record(change("2"));
    history.record(change("3"));
    expect(history.takeUndo()?.items[0].id).toBe("3");
    expect(history.canRedo).toBe(true);
    history.record(change("4"));
    expect(history.canRedo).toBe(false);
    expect(history.takeUndo()?.items[0].id).toBe("4");
    expect(history.takeUndo()?.items[0].id).toBe("2");
    expect(history.takeUndo()).toBeNull();
    expect(history.record({ items: [], pages: [] })).toBe(false);
  });
});
