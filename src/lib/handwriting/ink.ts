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
