import type { Page } from "../document";
import { PAGE_GAP, pageHeight, pageTops, pageWidth } from "./pages";

/*
  Kadr pulpitu z kartkami: przesunięcie i przybliżenie.

  Pulpit ma własny układ współrzędnych (jednostki strony, jak w content.json):
  strony leżą jedna pod drugą z odstępem PAGE_GAP, każda wyśrodkowana na
  szerokość najszerszej. Na ekranie punkt pulpitu (dx, dy) ląduje w
  (x + dx * zoom, y + dy * zoom) - x i y to piksele w ramce pulpitu.

  Granice przybliżenia jak w aplikacji (StrokeCanvas.MIN_ZOOM / MAX_ZOOM).
*/

export const MIN_ZOOM = 0.25;
export const MAX_ZOOM = 8;

/** Margines wokół kartki przy „dopasuj do szerokości" (StrokeCanvas.DESK_MARGIN). */
export const DESK_MARGIN = 24;

/**
 * „Dopasuj do szerokości" na bardzo szerokim ekranie dawało kartkę na trzy
 * ekrany wysokości. Powyżej tej skali dopasowanie przestaje rosnąć - dalej
 * przybliża się ręcznie.
 */
export const FIT_ZOOM_LIMIT = 2.5;

export type View = { x: number; y: number; zoom: number };

export type DeskLayout = {
  /** Szerokość pulpitu: najszersza strona. */
  width: number;
  /** Wysokość pulpitu: wszystkie strony z odstępami. */
  height: number;
  /** Lewy górny róg każdej strony na pulpicie. */
  pages: { left: number; top: number; width: number; height: number }[];
};

export function deskLayout(pages: Page[], gap = PAGE_GAP): DeskLayout {
  const width = pages.reduce((widest, page) => Math.max(widest, pageWidth(page)), 0);
  const tops = pageTops(pages, gap);
  const placed = pages.map((page, index) => {
    const w = pageWidth(page);
    return { left: (width - w) / 2, top: tops[index], width: w, height: pageHeight(page) };
  });
  const last = placed[placed.length - 1];
  return { width, height: last ? last.top + last.height : 0, pages: placed };
}

export function clampZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return 1;
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
}

/**
 * Jak dopasować kartkę: zwykle z marginesem i sufitem FIT_ZOOM_LIMIT. Na
 * pełnym ekranie kartka ma zająć cały monitor (jak w Whiteboard) - bez
 * marginesu i bez sufitu poniżej MAX_ZOOM.
 */
export type FitMode = { margin: number; limit: number };
export const PAGE_FIT: FitMode = { margin: DESK_MARGIN, limit: FIT_ZOOM_LIMIT };
export const SCREEN_FIT: FitMode = { margin: 0, limit: MAX_ZOOM };

/** Skala, przy której najszersza strona wypełnia ramkę (z marginesem trybu). */
export function fitWidthZoom(layout: DeskLayout, frameWidth: number, mode: FitMode = PAGE_FIT): number {
  if (layout.width <= 0 || frameWidth <= 0) return 1;
  return clampZoom(Math.min(mode.limit, (frameWidth - 2 * mode.margin) / layout.width));
}

/** Kadr „dopasuj do szerokości", z górą wskazanej strony przy górnej krawędzi. */
export function fitWidthView(
  layout: DeskLayout,
  frameWidth: number,
  pageIndex = 0,
  mode: FitMode = PAGE_FIT,
): View {
  const zoom = fitWidthZoom(layout, frameWidth, mode);
  const top = layout.pages[pageIndex]?.top ?? 0;
  return {
    zoom,
    x: (frameWidth - layout.width * zoom) / 2,
    y: DESK_MARGIN - top * zoom,
  };
}

/**
 * Przybliżenie wokół punktu ramki (fx, fy): punkt pulpitu pod nim zostaje
 * w miejscu - kartka nie ucieka spod kursora ani spod palców.
 */
export function zoomAround(view: View, factor: number, fx: number, fy: number): View {
  const zoom = clampZoom(view.zoom * factor);
  const ratio = zoom / view.zoom;
  return {
    zoom,
    x: fx - (fx - view.x) * ratio,
    y: fy - (fy - view.y) * ratio,
  };
}

/** Zakres przesunięcia w jednej osi: brzeg treści dochodzi najdalej do połowy ramki. */
function slide(position: number, content: number, frame: number): number {
  const slack = frame / 2;
  const highest = slack;
  const lowest = Math.min(highest, frame - slack - content);
  return Math.min(highest, Math.max(lowest, position));
}

/**
 * Pilnuje, żeby kartki nie odjechały całkiem z ramki (DeskBounds w aplikacji).
 *
 * Zwykle (`free` wyłączone) w poziomie tylko tyle, ile trzeba: pulpit nie
 * szerszy od ramki stoi na środku i jeździ wyłącznie góra-dół; szerszy
 * (przybliżony) da się przesuwać, ale jego brzeg nie odchodzi od brzegu ramki
 * dalej niż na DESK_MARGIN.
 *
 * Na pełnym ekranie (`free`) kartka jeździ jak po tablicy w Whiteboard: także
 * w prawo i w lewo, aż jej brzeg dojdzie do połowy ekranu. W pionie zawsze
 * zostaje co najmniej połowa ramki z kartką.
 */
export function clampView(
  view: View,
  layout: DeskLayout,
  frameWidth: number,
  frameHeight: number,
  free = false,
): View {
  const zoom = clampZoom(view.zoom);
  const contentWidth = layout.width * zoom;
  const contentHeight = layout.height * zoom;

  let x = view.x;
  if (free) {
    x = slide(x, contentWidth, frameWidth);
  } else if (contentWidth <= frameWidth + 0.5) {
    x = (frameWidth - contentWidth) / 2;
  } else {
    x = Math.min(DESK_MARGIN, Math.max(frameWidth - contentWidth - DESK_MARGIN, x));
  }

  const y = slide(view.y, contentHeight, frameHeight);
  return { x, y, zoom };
}

/** Punkt ramki na punkt pulpitu. */
export function frameToDesk(view: View, fx: number, fy: number): { x: number; y: number } {
  return { x: (fx - view.x) / view.zoom, y: (fy - view.y) / view.zoom };
}

/**
 * Strona pod punktem pulpitu. Odstęp między stronami dzieli się po połowie -
 * jak pageIndexAt w aplikacji - więc gest nigdy nie trafia „w nic".
 */
export function pageAtDeskY(layout: DeskLayout, deskY: number, gap = PAGE_GAP): number {
  const placed = layout.pages;
  for (let i = 0; i < placed.length; i += 1) {
    if (deskY <= placed[i].top + placed[i].height + gap / 2) return i;
  }
  return Math.max(0, placed.length - 1);
}

/** Strona, która zajmuje środek ramki - ta liczy się jako „bieżąca". */
export function currentPage(view: View, layout: DeskLayout, frameHeight: number): number {
  const middle = frameToDesk(view, 0, frameHeight / 2).y;
  return pageAtDeskY(layout, middle);
}

/** Kadr, w którym góra strony stoi przy górnej krawędzi ramki (z marginesem). */
export function viewShowingPage(view: View, layout: DeskLayout, pageIndex: number): View {
  const top = layout.pages[pageIndex]?.top ?? 0;
  return { ...view, y: DESK_MARGIN - top * view.zoom };
}

/**
 * Siła przybliżenia z kółka myszy albo gestu na gładziku. Gładzik przy
 * szczypaniu wysyła drobne kroki z wciśniętym Ctrl, kółko - duże skoki
 * (deltaMode 1 to wiersze, nie piksele). Jeden ząbek kółka to około 10%.
 */
export function wheelZoomFactor(deltaY: number, deltaMode: number): number {
  const pixels = deltaMode === 1 ? deltaY * 16 : deltaMode === 2 ? deltaY * 400 : deltaY;
  const step = Math.max(-100, Math.min(100, pixels));
  return Math.pow(1.1, -step / 100);
}
