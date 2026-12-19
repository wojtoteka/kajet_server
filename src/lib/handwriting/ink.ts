import type { Stroke } from "../document";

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
    default:
      return { width, cap: "round", highlighter: false };
  }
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
