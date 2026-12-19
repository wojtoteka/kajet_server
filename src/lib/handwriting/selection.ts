import { VALUES_PER_POINT, type Image, type Page, type Stroke, type TextBox } from "../document";
import { inPolygon, shapeBounds, shapeCenter, type Shape } from "../shapes";

/*
  Lasso i schowek kartki - Strokes.inLasso, StrokePlacement i PasteSpots
  z aplikacji, rozszerzone o kształty, zdjęcia i pola tekstowe.

  Kreska należy do zaznaczenia, gdy co najmniej 60% jej punktów leży w obrysie
  (próg z aplikacji). Kształt, zdjęcie i pole tekstowe - gdy w obrysie leży ich
  środek. Zaznaczenie puszczone po przeciągnięciu ląduje na stronie, nad którą
  jest jego środek, i zostaje dosunięte do kartki, jeśli się na niej mieści:
  aplikacja przycina rysunek do kartki, więc to, co wystawałoby na biurko,
  byłoby niewidoczne.
*/

export type Items = { strokes: Stroke[]; shapes: Shape[]; texts: TextBox[]; images: Image[] };
export type Picked = { strokes: string[]; shapes: string[]; texts: string[]; images: string[] };
export type Selection = Picked & { pageId: string };
export type Box = { left: number; top: number; right: number; bottom: number };

export const LASSO_THRESHOLD = 0.6;
/** O tyle odsuwa się każde kolejne wklejenie w to samo miejsce (PASTE_STEP). */
export const PASTE_STEP = 24;

export function noItems(): Items {
  return { strokes: [], shapes: [], texts: [], images: [] };
}

export function pickedCount(picked: Picked | null | undefined): number {
  if (!picked) return 0;
  return picked.strokes.length + picked.shapes.length + picked.texts.length + picked.images.length;
}

export function itemCount(items: Items): number {
  return items.strokes.length + items.shapes.length + items.texts.length + items.images.length;
}

export function strokeInLasso(stroke: Stroke, polygon: number[], threshold = LASSO_THRESHOLD): boolean {
  const points = stroke.points ?? [];
  const count = Math.floor(points.length / VALUES_PER_POINT);
  if (count === 0 || polygon.length < 6) return false;
  let inside = 0;
  for (let i = 0; i < count; i += 1) {
    if (inPolygon(points[i * VALUES_PER_POINT], points[i * VALUES_PER_POINT + 1], polygon)) inside += 1;
  }
  return inside / count >= threshold;
}

function boxCenterIn(x: number, y: number, width: number, height: number, polygon: number[]): boolean {
  return inPolygon(x + width / 2, y + height / 2, polygon);
}

/** Co z tej strony łapie obrys lassa (wierzchołki x, y, x, y, ... w układzie strony). */
export function pickInLasso(page: Page, polygon: number[]): Picked {
  if (polygon.length < 6) return { strokes: [], shapes: [], texts: [], images: [] };
  return {
    strokes: (page.strokes ?? []).filter((stroke) => strokeInLasso(stroke, polygon)).map((s) => s.id),
    shapes: (page.shapes ?? [])
      .filter((shape) => {
        const center = shapeCenter(shape);
        return inPolygon(center.x, center.y, polygon);
      })
      .map((shape) => shape.id),
    texts: (page.texts ?? [])
      .filter((box) => boxCenterIn(box.x, box.y, box.width, box.height, polygon))
      .map((box) => box.id),
    images: (page.images ?? [])
      .filter((image) => boxCenterIn(image.x, image.y, image.width, image.height, polygon))
      .map((image) => image.id),
  };
}

/** Wszystko ze strony - Ctrl+A. */
export function pickAll(page: Page): Picked {
  return {
    strokes: (page.strokes ?? []).map((entry) => entry.id),
    shapes: (page.shapes ?? []).map((entry) => entry.id),
    texts: (page.texts ?? []).map((entry) => entry.id),
    images: (page.images ?? []).map((entry) => entry.id),
  };
}

/** Rzeczy z zaznaczenia, które na stronie nadal są (ktoś mógł je w międzyczasie skasować). */
export function pickedItems(page: Page, picked: Picked): Items {
  const has = (list: string[]) => {
    const set = new Set(list);
    return (entry: { id: string }) => set.has(entry.id);
  };
  return {
    strokes: (page.strokes ?? []).filter(has(picked.strokes)),
    shapes: (page.shapes ?? []).filter(has(picked.shapes)),
    texts: (page.texts ?? []).filter(has(picked.texts)),
    images: (page.images ?? []).filter(has(picked.images)),
  };
}

export function idsOf(items: Items): Picked {
  return {
    strokes: items.strokes.map((entry) => entry.id),
    shapes: items.shapes.map((entry) => entry.id),
    texts: items.texts.map((entry) => entry.id),
    images: items.images.map((entry) => entry.id),
  };
}

/** Obrys rzeczy razem z grubością kresek. Pusto - null. */
export function itemsOutline(items: Items): Box | null {
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  const take = (l: number, t: number, r: number, b: number) => {
    if (![l, t, r, b].every(Number.isFinite)) return;
    left = Math.min(left, l);
    top = Math.min(top, t);
    right = Math.max(right, r);
    bottom = Math.max(bottom, b);
  };
  for (const stroke of items.strokes) {
    const points = stroke.points ?? [];
    const pad = (stroke.size || 0) / 2;
    for (let i = 0; i + 1 < points.length; i += VALUES_PER_POINT) {
      take(points[i] - pad, points[i + 1] - pad, points[i] + pad, points[i + 1] + pad);
    }
  }
  for (const shape of items.shapes) {
    const box = shapeBounds(shape);
    take(box.left, box.top, box.right, box.bottom);
  }
  for (const entry of [...items.texts, ...items.images]) {
    take(entry.x, entry.y, entry.x + entry.width, entry.y + entry.height);
  }
  return left === Infinity ? null : { left, top, right, bottom };
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function moveStroke(stroke: Stroke, dx: number, dy: number): Stroke {
  const points = stroke.points ?? [];
  const moved = points.slice();
  for (let i = 0; i + 1 < moved.length; i += VALUES_PER_POINT) {
    moved[i] = round(moved[i] + dx);
    moved[i + 1] = round(moved[i + 1] + dy);
  }
  return { ...stroke, points: moved };
}

/** Te same rzeczy przesunięte o (dx, dy). */
export function translateItems(items: Items, dx: number, dy: number): Items {
  if (dx === 0 && dy === 0) return items;
  return {
    strokes: items.strokes.map((stroke) => moveStroke(stroke, dx, dy)),
    shapes: items.shapes.map((shape) => ({ ...shape, x: round(shape.x + dx), y: round(shape.y + dy) })),
    texts: items.texts.map((box) => ({ ...box, x: round(box.x + dx), y: round(box.y + dy) })),
    images: items.images.map((image) => ({ ...image, x: Math.round(image.x + dx), y: Math.round(image.y + dy) })),
  };
}

/** Kopie ze świeżymi identyfikatorami - wklejenie nie może podmienić oryginału. */
export function freshIds(items: Items, newId: () => string): Items {
  return {
    strokes: items.strokes.map((entry) => ({ ...entry, id: newId() })),
    shapes: items.shapes.map((entry) => ({ ...entry, id: newId() })),
    texts: items.texts.map((entry) => ({ ...entry, id: newId() })),
    images: items.images.map((entry) => ({ ...entry, id: newId() })),
  };
}

/** Strona bez zaznaczonych rzeczy. */
export function withoutPicked(page: Page, picked: Picked): Page {
  const drop = (list: string[]) => {
    const set = new Set(list);
    return (entry: { id: string }) => !set.has(entry.id);
  };
  return {
    ...page,
    strokes: (page.strokes ?? []).filter(drop(picked.strokes)),
    shapes: (page.shapes ?? []).filter(drop(picked.shapes)),
    texts: (page.texts ?? []).filter(drop(picked.texts)),
    images: (page.images ?? []).filter(drop(picked.images)),
  };
}

/** Strona z dołożonymi rzeczami - na wierzchu, jak nowo narysowane. */
export function withItems(page: Page, items: Items): Page {
  return {
    ...page,
    strokes: [...(page.strokes ?? []), ...items.strokes],
    shapes: [...(page.shapes ?? []), ...items.shapes],
    texts: [...(page.texts ?? []), ...items.texts],
    images: [...(page.images ?? []), ...items.images],
  };
}

/** Rzeczy z zaznaczenia podmienione na nowe wersje, na swoich miejscach w spisach. */
export function replaceItems(page: Page, items: Items): Page {
  const swap = <T extends { id: string }>(list: T[] | undefined, fresh: T[]): T[] => {
    const byId = new Map(fresh.map((entry) => [entry.id, entry]));
    return (list ?? []).map((entry) => byId.get(entry.id) ?? entry);
  };
  return {
    ...page,
    strokes: swap(page.strokes, items.strokes),
    shapes: swap(page.shapes, items.shapes),
    texts: swap(page.texts, items.texts),
    images: swap(page.images, items.images),
  };
}

/**
 * Przesunięcie odcinka [from, to] tak, żeby zaczynał się w `start`, a gdy się
 * mieści - leżał w całości na 0..size. Za długi przylega do początku kartki
 * (StrokePlacement.onSheet).
 */
export function onSheet(from: number, to: number, start: number, size: number): number {
  const length = to - from;
  const placed = length >= size ? 0 : Math.min(Math.max(start, 0), size - length);
  return placed - from;
}

/**
 * Gdzie ląduje zaznaczenie puszczone po przeciągnięciu (StrokePlacement.landing):
 * `box` to jego obrys w układzie strony `page` (już po przesunięciu). Wynik to
 * strona docelowa i przesunięcie do jej układu, razem z dosunięciem do kartki.
 */
export function landing(
  box: Box,
  page: number,
  sheets: { width: number; height: number }[],
  gap: number,
): { page: number; dx: number; dy: number } {
  if (page < 0 || page >= sheets.length) return { page, dx: 0, dy: 0 };
  let target = page;
  let shiftY = 0;
  let middle = (box.top + box.bottom) / 2;
  while (target > 0 && middle < -gap / 2) {
    const step = sheets[target - 1].height + gap;
    middle += step;
    shiftY += step;
    target -= 1;
  }
  while (target < sheets.length - 1 && middle > sheets[target].height + gap / 2) {
    const step = sheets[target].height + gap;
    middle -= step;
    shiftY -= step;
    target += 1;
  }
  const sheet = sheets[target];
  const dx = onSheet(box.left, box.right, box.left, sheet.width);
  const dy = onSheet(box.top + shiftY, box.bottom + shiftY, box.top + shiftY, sheet.height);
  return { page: target, dx, dy: shiftY + dy };
}

/**
 * Przesunięcie wklejanych rzeczy: środkiem w punkcie (cx, cy) kartki, dosunięte
 * do niej w całości, jeśli się mieszczą (StrokePlacement.pasted).
 */
export function pasteOffset(
  box: Box,
  cx: number,
  cy: number,
  sheet: { width: number; height: number },
): { dx: number; dy: number } {
  const width = box.right - box.left;
  const height = box.bottom - box.top;
  return {
    dx: onSheet(box.left, box.right, cx - width / 2, sheet.width),
    dy: onSheet(box.top, box.bottom, cy - height / 2, sheet.height),
  };
}

/** Kilka wklejeń z rzędu w to samo miejsce odsuwa się o PASTE_STEP (PasteSpots). */
export class PasteSpots {
  private last: { page: string; x: number; y: number } | null = null;
  private repeats = 0;

  next(page: string, x: number, y: number): number {
    const same =
      this.last !== null &&
      this.last.page === page &&
      Math.abs(this.last.x - x) < 1 &&
      Math.abs(this.last.y - y) < 1;
    this.repeats = same ? this.repeats + 1 : 0;
    this.last = { page, x, y };
    return this.repeats * PASTE_STEP;
  }

  reset() {
    this.last = null;
    this.repeats = 0;
  }
}

// --- Schowek ---

/** Schowek kartki: rzeczy w układzie z obrysem od (0, 0) i notatka, z której pochodzą. */
export type Clip = { noteId: string | null; items: Items };

export const CLIP_KEY = "kajet-hw-clipboard";
/** Większych schowków nie wkładamy do localStorage - zostają w pamięci karty. */
export const CLIP_STORE_LIMIT = 2_000_000;

export function makeClip(items: Items, noteId: string | null): Clip | null {
  const box = itemsOutline(items);
  if (!box) return null;
  return { noteId, items: translateItems(items, -box.left, -box.top) };
}

export function parseClip(raw: string | null | undefined): Clip | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<Clip> | null;
    const items = data?.items;
    if (!items || typeof items !== "object") return null;
    const list = (value: unknown) => (Array.isArray(value) ? value : []);
    const clean: Items = {
      strokes: list(items.strokes).filter((entry) => entry && typeof entry.id === "string" && Array.isArray(entry.points)),
      shapes: list(items.shapes).filter((entry) => entry && typeof entry.id === "string" && typeof entry.kind === "string"),
      texts: list(items.texts).filter((entry) => entry && typeof entry.id === "string"),
      images: list(items.images).filter((entry) => entry && typeof entry.id === "string" && typeof entry.asset === "string"),
    };
    if (itemCount(clean) === 0) return null;
    return { noteId: typeof data?.noteId === "string" ? data.noteId : null, items: clean };
  } catch {
    return null;
  }
}

/**
 * Rzeczy ze schowka do wklejenia w notatce `noteId`. Zdjęcie to plik przy
 * notatce, z której je skopiowano - w innej notatce nie miałoby czego pokazać,
 * więc tam zostaje pominięte.
 */
export function clipFor(clip: Clip, noteId: string | null): Items {
  if (clip.noteId && clip.noteId === noteId) return clip.items;
  return { ...clip.items, images: [] };
}
