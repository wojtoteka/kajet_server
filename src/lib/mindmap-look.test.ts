import { describe, expect, it } from "vitest";
import { packStrokePoint, type MindEdge, type MindNode, type Stroke } from "./document";
import { createMindNode } from "./mindmap-note";
import {
  draggedFarEnough,
  fitInkLabel,
  hiddenDescendants,
  inkLabelPath,
  mindNodeTint,
  nodeNear,
  usesPaletteColour,
  visibleMindNodes,
} from "./mindmap-look";

const node = (id: string, x = 0, y = 0, extra: Partial<MindNode> = {}): MindNode =>
  createMindNode({ id, x, y, ...extra });
const edge = (fromId: string, toId: string): MindEdge => ({ id: `${fromId}-${toId}`, fromId, toId });

function stroke(xy: number[]): Stroke {
  const points: number[] = [];
  for (let i = 0; i < xy.length; i += 2) points.push(...packStrokePoint(xy[i], xy[i + 1], i * 8));
  return { id: `s${xy[0]}`, tool: "pen", color: -14474979, size: 2, input: "mouse", points };
}

describe("barwa węzła", () => {
  it("barwa z palety idzie przez zmienne motywu, jak folder", () => {
    const style = mindNodeTint({ colorId: "ceglany", customColor: 0 }) as Record<string, string>;
    expect(style["--tint"]).toBe("#a6392e");
    expect(style["--tint-dark"]).toBe("#e2857a");
    expect(style["--node"]).toBeUndefined();
  });

  it("nieznana nazwa barwy to grafit, jak FolderColor.fromId", () => {
    const style = mindNodeTint({ colorId: "bordo", customColor: 0 }) as Record<string, string>;
    expect(style["--tint"]).toBe("#5b584f");
  });

  it("własna barwa ma pierwszeństwo", () => {
    const style = mindNodeTint({ colorId: "ceglany", customColor: 0xffff0000 | 0 }) as Record<string, string>;
    expect(style["--node"]).toBe("rgb(255 0 0)");
  });

  it("zaznaczona kropka palety tylko bez własnej barwy", () => {
    expect(usesPaletteColour({ colorId: "zielen", customColor: 0 }, "zielen")).toBe(true);
    expect(usesPaletteColour({ colorId: "zielen", customColor: 5 }, "zielen")).toBe(false);
    expect(usesPaletteColour({ colorId: "cos", customColor: 0 }, "grafit")).toBe(true);
  });
});

describe("widoczne węzły", () => {
  it("zwinięty węzeł chowa całe poddrzewo, ale sam zostaje", () => {
    const nodes = [node("a"), node("b", 0, 0, { collapsed: true }), node("c"), node("d")];
    const edges = [edge("a", "b"), edge("b", "c"), edge("c", "d")];
    expect([...visibleMindNodes(nodes, edges)].sort()).toEqual(["a", "b"]);
    expect(hiddenDescendants(edges, "b")).toBe(2);
  });

  it("węzeł z drugim rodzicem należy do pierwszego - jak na tablecie", () => {
    const nodes = [node("a"), node("b", 0, 0, { collapsed: true }), node("c")];
    // c ma rodzica a (pierwsza linia) i dodatkową linię od b.
    const edges = [edge("a", "c"), edge("b", "c")];
    expect(visibleMindNodes(nodes, edges).has("c")).toBe(true);
  });

  it("pętla nie chowa węzłów ani nie zawiesza liczenia", () => {
    const nodes = [node("a"), node("b")];
    const edges = [edge("a", "b"), edge("b", "a")];
    expect([...visibleMindNodes(nodes, edges)].sort()).toEqual(["a", "b"]);
    expect(hiddenDescendants(edges, "a")).toBe(1);
  });
});

describe("łączenie przeciąganiem", () => {
  const nodes = [node("a", 0, 0), node("b", 400, 0)];

  it("trafia w węzeł i w jego pobliże, ale nie w źródło", () => {
    expect(nodeNear(nodes, 450, 30, "a")).toBe("b");
    expect(nodeNear(nodes, 380, 30, "a")).toBe("b");
    expect(nodeNear(nodes, 300, 30, "a")).toBeNull();
    expect(nodeNear(nodes, 50, 30, "a")).toBeNull();
  });

  it("nowy węzeł dopiero dalej niż próg od środka", () => {
    expect(draggedFarEnough(nodes[0], 120, 40)).toBe(false);
    expect(draggedFarEnough(nodes[0], 260, 32)).toBe(true);
  });
});

describe("podpis rysikiem", () => {
  it("wpisuje kreski w ramkę węzła, pomniejszając szerokie pismo", () => {
    const wide = stroke([100, 100, 420, 140]);
    const fitted = fitInkLabel(node("a", 500, 500), [wide]);
    const [x1, y1] = fitted.ink![0].points;
    const x2 = fitted.ink![0].points[6];
    // 160 szerokości węzła, 20 wyściółki: 140 na pismo.
    expect(x1).toBeCloseTo(10);
    expect(x2).toBeCloseTo(150);
    expect(y1).toBeGreaterThanOrEqual(0);
    expect(fitted.height).toBe(64);
    expect(fitted.ink![0].size).toBeCloseTo(2 * (140 / 320));
  });

  it("małego pisma nie powiększa, tylko je wyśrodkowuje", () => {
    const small = stroke([10, 10, 50, 30]);
    const fitted = fitInkLabel(node("a"), [small]);
    const points = fitted.ink![0].points;
    expect(points[0]).toBeCloseTo((160 - 40) / 2);
    expect(points[6] - points[0]).toBeCloseTo(40);
    expect(points[1]).toBeCloseTo((64 - 20) / 2);
  });

  it("wysokie pismo powiększa węzeł", () => {
    const tall = stroke([0, 0, 10, 200]);
    const fitted = fitInkLabel(node("a"), [tall]);
    expect(fitted.height).toBe(212);
  });

  it("puste okienko kasuje podpis", () => {
    const withInk = node("a", 0, 0, { ink: [stroke([0, 0, 5, 5])] });
    expect(fitInkLabel(withInk, []).ink).toEqual([]);
  });

  it("czas, nacisk i pochylenie zostają", () => {
    const original = stroke([0, 0, 10, 10]);
    const fitted = fitInkLabel(node("a"), [original]);
    expect(fitted.ink![0].points.slice(2, 6)).toEqual(original.points.slice(2, 6));
  });

  it("ścieżka to łamana przez punkty", () => {
    expect(inkLabelPath(stroke([1, 2, 3, 4]))).toBe("M 1 2 L 3 4");
    expect(inkLabelPath(stroke([1, 2]))).toBe("");
  });
});
