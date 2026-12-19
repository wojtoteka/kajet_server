import { VALUES_PER_POINT, type Stroke } from "../document";

/*
  Wygląd kreski według narzędzia z content.json (InkTool w aplikacji):
  pen, fineliner, pencil, dashed, highlighter. Wspólne dla edytora, podglądu
  i druku, żeby kreska z tabletu wyglądała wszędzie tak samo.

  Aplikacja maluje pędzlami androidx.ink (nacisk, faktura ołówka). Strona
  rysuje zwykłą ścieżką SVG, więc oddaje to, co da się oddać bez rastra:
  przerywaną linię kreskami, ołówek - lżej, zakreślacz - mieszaniem barw.
*/

export type StrokeLook = {
  width: number;
  opacity?: number;
  dash?: string;
  cap: "round" | "butt";
  highlighter: boolean;
  /**
   * Pióro prowadzone rysikiem: grubość idzie za naciskiem (pressurePen
   * w aplikacji). Rysuje się wtedy wypełniony obrys, nie kreska stałej grubości.
   */
  pressure?: boolean;
};

/** Ołówek kładzie grafit lżej niż tusz. */
export const PENCIL_OPACITY = 0.78;

export function strokeLook(stroke: Stroke): StrokeLook {
  const width = stroke.size || 2;
  switch (stroke.tool) {
    case "highlighter":
      return { width, cap: "round", highlighter: true };
    case "dashed":
      return { width, dash: `${round(width * 3)} ${round(width * 2.4)}`, cap: "butt", highlighter: false };
    case "pencil":
      return { width, opacity: PENCIL_OPACITY, cap: "round", highlighter: false };
    case "fineliner":
      // Cienkopis to w aplikacji pędzel stałej grubości (marker).
      return { width, cap: "round", highlighter: false };
    default:
      // Pióro (pressurePen). Brak pola input to w aplikacji rysik
      // (InputKind.STYLUS jest domyślny), a nieznane narzędzie rysuje się jak pióro.
      return { width, cap: "round", highlighter: false, pressure: (stroke.input ?? "stylus") === "stylus" };
  }
}

/**
 * Grubość pióra przy danym nacisku: lekki dotyk to cienka linia, mocny -
 * trochę grubsza niż ustawiona. Przy naciśnięciu 0,73 wychodzi dokładnie
 * ustawiona grubość.
 */
export function pressureWidth(size: number, pressure: number): number {
  const p = Number.isFinite(pressure) && pressure >= 0 ? Math.min(1, pressure) : 0.5;
  return size * Math.min(1.2, Math.max(0.3, 0.45 + 0.75 * p));
}

function fixed(value: number): string {
  return String(Math.round(value * 100) / 100);
}

/**
 * Obrys kreski o grubości zależnej od nacisku - do wypełnienia. Krawędzie idą
 * po obu stronach kreski (prostopadle do kierunku pisania), końce są okrągłe,
 * a grubość jest wygładzona, żeby drżenie nacisku nie robiło frędzli.
 */
export function pressureOutlinePath(points: number[], size: number): string {
  const xs: number[] = [];
  const ys: number[] = [];
  const ws: number[] = [];
  for (let i = 0; i + 3 < points.length + 3 && i + 1 < points.length; i += VALUES_PER_POINT) {
    const x = points[i];
    const y = points[i + 1];
    const w = pressureWidth(size || 2, points[i + 3]);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    const n = xs.length;
    if (n > 0 && Math.hypot(x - xs[n - 1], y - ys[n - 1]) < 0.2) {
      ws[n - 1] = Math.max(ws[n - 1], w);
      continue;
    }
    xs.push(x);
    ys.push(y);
    ws.push(w);
  }
  const count = xs.length;
  if (count === 0) return "";
  // Wygładzenie grubości w obie strony - bez przesunięcia względem pisma.
  for (let i = 1; i < count; i += 1) ws[i] = ws[i] * 0.6 + ws[i - 1] * 0.4;
  for (let i = count - 2; i >= 0; i -= 1) ws[i] = ws[i] * 0.6 + ws[i + 1] * 0.4;

  if (count === 1) {
    const r = ws[0] / 2;
    return `M ${fixed(xs[0] - r)} ${fixed(ys[0])} a ${fixed(r)} ${fixed(r)} 0 1 0 ${fixed(2 * r)} 0 a ${fixed(r)} ${fixed(r)} 0 1 0 ${fixed(-2 * r)} 0 Z`;
  }

  const ax: number[] = [];
  const ay: number[] = [];
  const bx: number[] = [];
  const by: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const from = Math.max(0, i - 1);
    const to = Math.min(count - 1, i + 1);
    let dx = xs[to] - xs[from];
    let dy = ys[to] - ys[from];
    const length = Math.hypot(dx, dy) || 1;
    dx /= length;
    dy /= length;
    const half = ws[i] / 2;
    ax.push(xs[i] - dy * half);
    ay.push(ys[i] + dx * half);
    bx.push(xs[i] + dy * half);
    by.push(ys[i] - dx * half);
  }

  const side = (px: number[], py: number[], order: number[]) => {
    let path = "";
    for (let k = 1; k < order.length - 1; k += 1) {
      const i = order[k];
      const j = order[k + 1];
      path += ` Q ${fixed(px[i])} ${fixed(py[i])} ${fixed((px[i] + px[j]) / 2)} ${fixed((py[i] + py[j]) / 2)}`;
    }
    const last = order[order.length - 1];
    return `${path} L ${fixed(px[last])} ${fixed(py[last])}`;
  };
  const forward = Array.from({ length: count }, (_, i) => i);
  const backward = [...forward].reverse();
  const endR = fixed(ws[count - 1] / 2);
  const startR = fixed(ws[0] / 2);
  return (
    `M ${fixed(ax[0])} ${fixed(ay[0])}` +
    side(ax, ay, forward) +
    ` A ${endR} ${endR} 0 0 0 ${fixed(bx[count - 1])} ${fixed(by[count - 1])}` +
    side(bx, by, backward) +
    ` A ${startR} ${startR} 0 0 0 ${fixed(ax[0])} ${fixed(ay[0])} Z`
  );
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

// --- Pisaki jak w aplikacji (Brushes, PenSettings) ---

/** Rodzaje pióra w kolejności paska - Brushes.penKinds w aplikacji. */
export const PEN_KINDS = ["pen", "fineliner", "pencil", "dashed"] as const;
export type PenKind = (typeof PEN_KINDS)[number];

/** Grubości pióra i zakreślacza - Brushes.penWidths / highlighterWidth. */
export const PEN_WIDTHS = [0.6, 1.2, 2, 3.2, 5, 8, 12];
export const HIGHLIGHTER_WIDTHS = [8, 12, 16, 24, 32];

/** Promienie gumki (PenSettings.eraserRadius = 12 w aplikacji). */
export const ERASER_RADII = [6, 12, 20, 32];

export type PenPrefs = {
  penKind: PenKind;
  penWidth: number;
  highlighterWidth: number;
  eraserRadius: number;
  /** Gumka do całej kreski (ERASER_STROKE) zamiast wycierania kawałka. */
  eraserWhole: boolean;
};

export const DEFAULT_PEN_PREFS: PenPrefs = {
  penKind: "pen",
  penWidth: 2,
  highlighterWidth: 16,
  eraserRadius: 12,
  eraserWhole: false,
};

/** Klucz w localStorage - pisak zostaje między notatkami, jak RememberedPen. */
export const PEN_PREFS_KEY = "kajet-hw-pen";

function oneOf(list: number[], value: unknown, fallback: number): number {
  return typeof value === "number" && list.includes(value) ? value : fallback;
}

/** Odczyt zapamiętanego pisaka - wszystko spoza znanych wartości wraca do domyślnych. */
export function parsePenPrefs(raw: string | null | undefined): PenPrefs {
  let data: Record<string, unknown> = {};
  try {
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) data = parsed;
  } catch {
    // Zepsuty wpis - zostają domyślne.
  }
  const kind = PEN_KINDS.includes(data.penKind as PenKind) ? (data.penKind as PenKind) : "pen";
  return {
    penKind: kind,
    penWidth: oneOf(PEN_WIDTHS, data.penWidth, DEFAULT_PEN_PREFS.penWidth),
    highlighterWidth: oneOf(HIGHLIGHTER_WIDTHS, data.highlighterWidth, DEFAULT_PEN_PREFS.highlighterWidth),
    eraserRadius: oneOf(ERASER_RADII, data.eraserRadius, DEFAULT_PEN_PREFS.eraserRadius),
    eraserWhole: data.eraserWhole === true,
  };
}

/** Następna grubość w spisie: o jeden w górę albo w dół, bez wychodzenia poza spis. */
export function stepIn(list: number[], current: number, direction: 1 | -1): number {
  let index = list.findIndex((value) => value >= current - 1e-6);
  if (index < 0) index = list.length - 1;
  else if (direction < 0 && list[index] > current + 1e-6) index -= 1;
  else if (list[index] <= current + 1e-6) index += direction;
  return list[Math.min(list.length - 1, Math.max(0, index))];
}
