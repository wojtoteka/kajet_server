/*
  Mapa myśli na planszy: to, co musi wyglądać i działać tak samo jak w
  aplikacji na tablecie (editor/mindmap: MindMapEditor.kt, MindMapLayout.kt,
  MindMapInk.kt, MindMapViewModel.kt). Same rachunki, bez Reacta - żeby dało
  się je sprawdzić testem obok kodu aplikacji.
*/

import type { CSSProperties } from "react";
import { displayInkColor, type MindEdge, type MindNode, type Stroke, VALUES_PER_POINT } from "./document";
import { folderColour } from "./folder-look";

/** Wyściółka węzła w jednostkach mapy (MindMapSizes.PAD_X / PAD_Y). */
export const NODE_PAD_X = 20;
export const NODE_PAD_Y = 12;

/**
 * O ile kursor może minąć się z węzłem przy ciągnięciu linii i dalej trafić
 * (GRAB_MARGIN w aplikacji).
 */
export const GRAB_MARGIN = 36;

/** Od tej odległości puszczenie linii w pustym miejscu stawia tam nowy węzeł. */
export const CONNECT_THRESHOLD = 60;

/*
  Barwa węzła. Aplikacja zapisuje wybór z palety jako `colorId` i zeruje
  `customColor` - węzeł bierze wtedy barwę z tej samej dwunastki co foldery,
  jaśniejszą na ciemnej kartce. `customColor` różne od zera to barwa własna.

  Strona pokazywała dotąd każdy węzeł bez własnej barwy w kolorze akcentu,
  więc węzeł pomalowany na tablecie z palety (np. „Ceglany") był na stronie
  zielony. Teraz obie strony liczą barwę tak samo. Odcień idzie zmienną CSS
  (--node), bo jasny i ciemny wariant rozstrzyga motyw, nie ten kod.
*/
export function mindNodeTint(node: Pick<MindNode, "colorId" | "customColor">): CSSProperties {
  if (node.customColor) {
    return { ["--node" as string]: displayInkColor(node.customColor, "var(--accent)") };
  }
  const colour = folderColour(node.colorId);
  return {
    ["--tint" as string]: colour.light,
    ["--tint-dark" as string]: colour.dark,
  };
}

/** Węzeł używa barwy z palety (a nie własnej) - i to właśnie tej. */
export function usesPaletteColour(node: Pick<MindNode, "colorId" | "customColor">, id: string): boolean {
  return !node.customColor && folderColour(node.colorId).id === id;
}

/*
  Które węzły widać. Ta sama reguła co MindMapLayout.visible w aplikacji:
  drzewo układa się po PIERWSZEJ krawędzi prowadzącej do węzła, a zwinięcie
  chowa dzieci tylko w tym drzewie. Węzeł doczepiony dodatkową linią do
  zwiniętej gałęzi zostaje więc na wierzchu - na tablecie tak samo.
*/
export function visibleMindNodes(nodes: MindNode[], edges: MindEdge[]): Set<string> {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const children = new Map<string, string[]>();
  const parentOf = new Map<string, string>();
  for (const edge of edges) {
    if (!byId.has(edge.fromId) || !byId.has(edge.toId)) continue;
    if (parentOf.has(edge.toId)) continue;
    children.set(edge.fromId, [...(children.get(edge.fromId) ?? []), edge.toId]);
    parentOf.set(edge.toId, edge.fromId);
  }

  const visible = new Set<string>();
  const descend = (id: string) => {
    if (visible.has(id)) return;
    visible.add(id);
    if (byId.get(id)?.collapsed) return;
    for (const child of children.get(id) ?? []) descend(child);
  };
  for (const node of nodes) {
    if (!parentOf.has(node.id)) descend(node.id);
  }

  // Węzły w pętli też pokazujemy, chyba że wyżej leży zwinięty rodzic.
  const underCollapsed = (id: string): boolean => {
    const seen = new Set<string>();
    let current = parentOf.get(id);
    while (current !== undefined && !seen.has(current)) {
      seen.add(current);
      if (byId.get(current)?.collapsed) return true;
      current = parentOf.get(current);
    }
    return false;
  };
  for (const node of nodes) {
    if (!visible.has(node.id) && !underCollapsed(node.id)) visible.add(node.id);
  }
  return visible;
}

/** Ilu potomków chowa zwinięcie węzła. Odporne na pętle (hiddenDescendants). */
export function hiddenDescendants(edges: MindEdge[], id: string): number {
  const seen = new Set<string>();
  const walk = (current: string) => {
    for (const edge of edges) {
      if (edge.fromId === current && edge.toId !== id && !seen.has(edge.toId)) {
        seen.add(edge.toId);
        walk(edge.toId);
      }
    }
  };
  walk(id);
  return seen.size;
}

/*
  Węzeł pod kursorem przy ciągnięciu linii - a jeśli kursor minął się o włos,
  najbliższy w zasięgu GRAB_MARGIN (nodeNear w aplikacji). Bez tego połowa
  prób łączenia małych węzłów kończyła się nowym, pustym węzłem obok.
*/
export function nodeNear(
  nodes: MindNode[],
  x: number,
  y: number,
  exceptId: string,
  margin = GRAB_MARGIN,
): string | null {
  const candidates = nodes.filter((node) => node.id !== exceptId);
  for (let i = candidates.length - 1; i >= 0; i--) {
    const node = candidates[i];
    const width = node.width ?? 160;
    const height = node.height ?? 64;
    if (x >= node.x && x <= node.x + width && y >= node.y && y <= node.y + height) return node.id;
  }
  let best: string | null = null;
  let bestDistance = margin;
  for (const node of candidates) {
    const width = node.width ?? 160;
    const height = node.height ?? 64;
    const dx = Math.max(node.x - x, 0, x - (node.x + width));
    const dy = Math.max(node.y - y, 0, y - (node.y + height));
    const distance = Math.hypot(dx, dy);
    if (distance <= bestDistance) {
      bestDistance = distance;
      best = node.id;
    }
  }
  return best;
}

/** Linia puszczona dość daleko od węzła, żeby postawić tam nowy węzeł. */
export function draggedFarEnough(from: MindNode, x: number, y: number): boolean {
  const centreX = from.x + (from.width ?? 160) / 2;
  const centreY = from.y + (from.height ?? 64) / 2;
  return Math.hypot(x - centreX, y - centreY) > CONNECT_THRESHOLD;
}

/*
  Podpis rysikiem wpisany w węzeł (MindMapInk.fitted w aplikacji).

  Okienko rysunku oddaje kreski w swojej mierze. Przy zapisie obrys pisma
  idzie do rogu węzła, skala dociąga go do szerokości węzła (nigdy nie
  powiększa), a reszta miejsca rozkłada się po równo z obu stron. Pismo wyższe
  niż węzeł dostaje wyższy węzeł - węzeł tylko rośnie.
*/
export function fitInkLabel(node: MindNode, strokes: Stroke[]): MindNode {
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (const stroke of strokes) {
    const points = stroke.points ?? [];
    for (let i = 0; i + 1 < points.length; i += VALUES_PER_POINT) {
      left = Math.min(left, points[i]);
      right = Math.max(right, points[i]);
      top = Math.min(top, points[i + 1]);
      bottom = Math.max(bottom, points[i + 1]);
    }
  }
  if (!Number.isFinite(left)) return { ...node, ink: [] };

  const width = node.width ?? 160;
  const usable = width - NODE_PAD_X;
  const scale = Math.min(1, usable / Math.max(1, right - left));
  const inkWidth = (right - left) * scale;
  const inkHeight = (bottom - top) * scale;
  const height = Math.max(node.height ?? 64, inkHeight + NODE_PAD_Y);
  const dx = (width - inkWidth) / 2 - left * scale;
  const dy = (height - inkHeight) / 2 - top * scale;

  const round = (value: number) => Math.round(value * 100) / 100;
  return {
    ...node,
    height,
    ink: strokes.map((stroke) => ({
      ...stroke,
      size: stroke.size * scale,
      points: (stroke.points ?? []).map((value, index) => {
        const slot = index % VALUES_PER_POINT;
        if (slot === 0) return round(value * scale + dx);
        if (slot === 1) return round(value * scale + dy);
        return value;
      }),
    })),
  };
}

/** Kreska podpisu jako ścieżka SVG - łamana, jak drawStrokes w aplikacji. */
export function inkLabelPath(stroke: Stroke): string {
  const points = stroke.points ?? [];
  if (points.length < VALUES_PER_POINT * 2) return "";
  let path = `M ${points[0]} ${points[1]}`;
  for (let i = VALUES_PER_POINT; i + 1 < points.length; i += VALUES_PER_POINT) {
    path += ` L ${points[i]} ${points[i + 1]}`;
  }
  return path;
}
