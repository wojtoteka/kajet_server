import { VALUES_PER_POINT, type Page, type Stroke } from "../document";
import { shapeBounds } from "../shapes";

/*
  Kartka notatki odręcznej: wymiary, wzrost i brzeg - te same liczby co
  w aplikacji (NotePage, StrokeCanvas, HandwritingViewModel.growIfNeeded).

  Aplikacja rysuje każdą stronę przyciętą do jej prostokąta. Atrament poniżej
  `height` istnieje w pliku, ale na tablecie go nie widać. Dlatego strona na
  www nie może rosnąć „tylko na ekranie": albo dokłada stronę (tryb A4), albo
  wydłuża kartkę i ta wysokość idzie do zapisu (tryb jednej długiej strony) -
  dokładnie tak jak aplikacja.
*/

export const A4_WIDTH = 595;
export const A4_HEIGHT = 842;

/** O tyle wydłuża się długa strona (NotePage.SCROLL_STEP). */
export const SCROLL_STEP = 842;

/** Tak blisko dolnej krawędzi strona rośnie (HandwritingViewModel.GROW_THRESHOLD). */
export const GROW_THRESHOLD = 90;

/** Odstęp między stronami na pulpicie (StrokeCanvas.PAGE_GAP). */
export const PAGE_GAP = 24;

/** Zapas pod atramentem, który wystawał poza kartkę - przy naprawie wysokości. */
export const HIDDEN_INK_MARGIN = 24;

/**
 * Najwyższa wysokość strony, jaką przyjmujemy z zewnątrz. Długa strona rośnie
 * o 842 przy każdym zbliżeniu do dołu, więc nawet bardzo długa notatka zostaje
 * daleko poniżej. To tylko zapora przed liczbą z kosmosu w pliku.
 */
export const MAX_PAGE_HEIGHT = SCROLL_STEP * 500;

/** Najszerszą stronę też trzymamy w ryzach - aplikacja zna tylko A4. */
export const MAX_PAGE_WIDTH = 4000;

export function pageWidth(page: Page | undefined): number {
  const value = page?.width;
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : A4_WIDTH;
}

export function pageHeight(page: Page | undefined): number {
  const value = page?.height;
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : A4_HEIGHT;
}

function strokeBottom(stroke: Stroke): number {
  let bottom = Number.NEGATIVE_INFINITY;
  const points = stroke.points ?? [];
  for (let i = 1; i < points.length; i += VALUES_PER_POINT) {
    const value = points[i];
    if (Number.isFinite(value) && value > bottom) bottom = value;
  }
  // Same punkty, bez grubości - jak Stroke.bounds() w aplikacji. Kreska ucięta
  // na brzegu kończy się dokładnie na nim, a pół grubości pod krawędzią i tak
  // przycina kartka.
  return bottom;
}

/**
 * Najniższy punkt zawartości strony: kresek, kształtów, zdjęć i pól tekstowych.
 * Pusta strona daje minus nieskończoność.
 */
export function pageContentBottom(page: Page): number {
  let bottom = Number.NEGATIVE_INFINITY;
  for (const stroke of page.strokes ?? []) bottom = Math.max(bottom, strokeBottom(stroke));
  for (const shape of page.shapes ?? []) {
    const box = shapeBounds(shape);
    if (Number.isFinite(box.bottom)) bottom = Math.max(bottom, box.bottom);
  }
  for (const image of page.images ?? []) {
    const value = (image.y ?? 0) + (image.height ?? 0);
    if (Number.isFinite(value)) bottom = Math.max(bottom, value);
  }
  for (const box of page.texts ?? []) {
    const value = (box.y ?? 0) + (box.height ?? 0);
    if (Number.isFinite(value)) bottom = Math.max(bottom, value);
  }
  return bottom;
}

function newPageId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `hw-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Pusta strona o wymiarach poprzedniej - tak dokłada je aplikacja. */
export function blankPageLike(previous: Page | undefined, id = newPageId()): Page {
  return {
    id,
    width: pageWidth(previous),
    height: pageHeight(previous),
    strokes: [],
    shapes: [],
    texts: [],
    images: [],
    recognized: [],
  };
}

/**
 * Wzrost kartki po dołożeniu czegoś na stronę `index` - growIfNeeded z aplikacji.
 *
 * Liczy się tylko ostatnia strona i tylko wtedy, gdy zawartość zeszła na
 * GROW_THRESHOLD od dołu. W trybie A4 dochodzi nowa strona, w trybie jednej
 * długiej strony kartka wydłuża się o SCROLL_STEP. Bez wzrostu wraca ta sama
 * tablica (porównanie przez ===).
 */
export function grownPages(pages: Page[], index: number, pageMode: string | undefined): Page[] {
  if (index !== pages.length - 1) return pages;
  const sheet = pages[index];
  if (!sheet) return pages;
  const lowest = pageContentBottom(sheet);
  if (!Number.isFinite(lowest)) return pages;
  const height = pageHeight(sheet);
  if (lowest < height - GROW_THRESHOLD) return pages;

  if (pageMode === "scroll") {
    return pages.map((entry, at) =>
      at === index ? { ...entry, height: Math.min(MAX_PAGE_HEIGHT, height + SCROLL_STEP) } : entry,
    );
  }
  return [...pages, blankPageLike(sheet)];
}

/**
 * Wysokość, przy której cała zawartość strony jest widoczna w aplikacji.
 * Strona, której nic nie wystaje, zostaje taka, jaka była.
 */
export function heightShowingContent(page: Page): number {
  const height = pageHeight(page);
  const lowest = pageContentBottom(page);
  if (!Number.isFinite(lowest) || lowest <= height) return height;
  return Math.min(MAX_PAGE_HEIGHT, Math.ceil(lowest + HIDDEN_INK_MARGIN));
}

/**
 * Naprawa atramentu schowanego pod dolną krawędzią: dawny edytor na stronie
 * powiększał płótno, ale zapisywał starą wysokość, więc aplikacja ucinała to,
 * co napisano niżej. Strona wydłuża się tak, żeby wszystko było widać. Bez
 * zmian wraca ta sama tablica.
 */
export function fitHeightsToContent(pages: Page[]): Page[] {
  let changed = false;
  const next = pages.map((page) => {
    const height = heightShowingContent(page);
    if (height === pageHeight(page) && page.height === height) return page;
    changed = true;
    return { ...page, height };
  });
  return changed ? next : pages;
}

/**
 * Ułamek drogi od punktu na kartce do punktu poza nią, na którym odcinek
 * przecina brzeg - PageEdge.exit z aplikacji. 0 to punkt na kartce, 1 - ten
 * poza nią. Gdy drugi punkt też leży na kartce, wynik to 1.
 */
export function edgeExit(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  width: number,
  height: number,
): number {
  return Math.min(axisExit(fromX, toX, width), axisExit(fromY, toY, height));
}

function axisExit(from: number, to: number, size: number): number {
  if (to > size && from < size) return (size - from) / (to - from);
  if (to < 0 && from > 0) return from / (from - to);
  if (to > size || to < 0) return 0;
  return 1;
}

/** Punkt leży na kartce. Sam brzeg też się liczy (PageEdge.inside). */
export function insidePage(x: number, y: number, width: number, height: number): boolean {
  return x >= 0 && x <= width && y >= 0 && y <= height;
}

/** Punkt na brzegu kartki między punktem na niej a punktem poza nią. */
export function edgePoint(
  inside: { x: number; y: number },
  outside: { x: number; y: number },
  width: number,
  height: number,
): { x: number; y: number } {
  const t = edgeExit(inside.x, inside.y, outside.x, outside.y, width, height);
  return {
    x: Math.min(width, Math.max(0, inside.x + (outside.x - inside.x) * t)),
    y: Math.min(height, Math.max(0, inside.y + (outside.y - inside.y) * t)),
  };
}

/** Górna krawędź każdej strony na pulpicie, gdy leżą jedna pod drugą. */
export function pageTops(pages: Page[], gap = PAGE_GAP): number[] {
  const tops: number[] = [];
  let top = 0;
  for (const page of pages) {
    tops.push(top);
    top += pageHeight(page) + gap;
  }
  return tops;
}
