/*
  Treść notatki, którą aplikacja na pewno odczyta.

  Aplikacja czyta content.json przez kotlinx.serialization (NoteCodec) ściśle:
  nieznana wartość wyliczenia („laser" w polu narzędzia), null w polu bez
  znaku zapytania, ułamek w polu Int albo napis w polu liczbowym to błąd
  CAŁEJ notatki - a synchronizacja zatrzymuje się na niej przy każdej próbie.
  Serwer przyjmował zaś dowolny JSON od każdego, kto ma prawo edycji, także od
  osoby z odnośnikiem bez konta.

  To sito przepuszcza dokument przez model z aplikacji (NoteDocument.kt,
  Ink.kt): złe wartości wracają do domyślnych, rzeczy bez wymaganych pól
  (identyfikator, położenie) wypadają. Co jest identyczne z poprzednią wersją
  notatki, przechodzi bez zmian - nowsza aplikacja może pisać wartości, których
  ten spis jeszcze nie zna, i sito nie ma prawa ich zepsuć, dopóki nikt ich nie
  ruszał.
*/

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type Obj = { [key: string]: Json };

/** Float w aplikacji to 32 bity: większa liczba staje się nieskończonością i dekodowanie pada. */
const FLOAT_MAX = 3e38;
const INT_MIN = -2147483648;
const INT_MAX = 2147483647;

const isObj = (value: unknown): value is Obj =>
  typeof value === "object" && value !== null && !Array.isArray(value);

type Spec =
  | { t: "string"; req?: string }
  | { t: "int"; req?: number }
  | { t: "long"; req?: number }
  | { t: "float"; req?: number }
  | { t: "bool" }
  | { t: "enum"; values: readonly string[]; req?: string; nullable?: boolean }
  | { t: "strings" }
  | { t: "floats" }
  /** `req` - lista wymagana w aplikacji (bez wartości domyślnej): brakująca staje się pusta. */
  | { t: "items"; of: Fields; keyed?: boolean; req?: Json[] }
  | { t: "object"; of: Fields };

/** Pola obiektu; `need` - bez tego pola rzecz wypada (nie ma czym go zastąpić). */
type Fields = { [key: string]: Spec & { need?: boolean } };

const INK_TOOLS = ["pen", "highlighter", "fineliner", "pencil", "dashed"] as const;
const INPUTS = ["stylus", "finger", "mouse"] as const;
const BACKGROUNDS = ["plain", "lined", "grid", "dots", "stave"] as const;
const FONTS = ["heading", "body", "mono"] as const;
const ALIGNS = ["left", "center", "right"] as const;
const SHAPES = ["line", "arrow", "rect", "round_rect", "ellipse", "triangle", "diamond", "star"] as const;
/** Atrament domyślny (#23211d) - gdy barwa jest wymagana, a przyszła zła. */
const INK = -14474979;

const STROKE: Fields = {
  id: { t: "string", need: true },
  tool: { t: "enum", values: INK_TOOLS, req: "pen" },
  color: { t: "int", req: INK },
  size: { t: "float", req: 2 },
  epsilon: { t: "float" },
  input: { t: "enum", values: INPUTS, req: "stylus" },
  points: { t: "floats" },
};

const PAGE: Fields = {
  id: { t: "string", need: true },
  width: { t: "float" },
  height: { t: "float" },
  background: { t: "enum", values: BACKGROUNDS, nullable: true },
  strokes: { t: "items", of: STROKE, keyed: true },
  shapes: {
    t: "items",
    keyed: true,
    of: {
      id: { t: "string", need: true },
      kind: { t: "enum", values: SHAPES, req: "rect" },
      x: { t: "float", need: true },
      y: { t: "float", need: true },
      width: { t: "float", need: true },
      height: { t: "float", need: true },
      rotation: { t: "float" },
      color: { t: "int", req: INK },
      strokeWidth: { t: "float" },
      fill: { t: "int" },
      opacity: { t: "float" },
      corner: { t: "float" },
    },
  },
  texts: {
    t: "items",
    keyed: true,
    of: {
      id: { t: "string", need: true },
      x: { t: "float", need: true },
      y: { t: "float", need: true },
      width: { t: "float", need: true },
      height: { t: "float", need: true },
      text: { t: "string" },
      fontSize: { t: "float" },
      color: { t: "int", req: INK },
      bold: { t: "bool" },
      italic: { t: "bool" },
      underline: { t: "bool" },
      font: { t: "enum", values: FONTS },
      align: { t: "enum", values: ALIGNS },
      background: { t: "int" },
    },
  },
  images: {
    t: "items",
    keyed: true,
    of: {
      id: { t: "string", need: true },
      asset: { t: "string", need: true },
      x: { t: "float", need: true },
      y: { t: "float", need: true },
      width: { t: "float", need: true },
      height: { t: "float", need: true },
      rotation: { t: "float" },
    },
  },
  recognized: {
    t: "items",
    keyed: true,
    of: {
      id: { t: "string", need: true },
      text: { t: "string", req: "" },
      x: { t: "float", need: true },
      y: { t: "float", need: true },
      width: { t: "float", need: true },
      height: { t: "float", need: true },
      strokeIds: { t: "strings" },
    },
  },
};

const DOCUMENT: Fields = {
  format: { t: "int" },
  id: { t: "string", need: true },
  kind: { t: "enum", values: ["handwritten", "text", "mindmap"], need: true },
  title: { t: "string", req: "" },
  createdAt: { t: "long", req: 0 },
  updatedAt: { t: "long", req: 0 },
  tags: { t: "strings" },
  favorite: { t: "bool" },
  handwriting: {
    t: "object",
    of: {
      pageMode: { t: "enum", values: ["a4", "scroll"], req: "a4" },
      background: { t: "enum", values: BACKGROUNDS, req: "lined" },
      pages: { t: "items", of: PAGE, keyed: true, req: [] },
    },
  },
  text: {
    t: "object",
    of: {
      markdown: { t: "string" },
      drawings: {
        t: "items",
        of: {
          asset: { t: "string", need: true },
          source: { t: "string", need: true },
          width: { t: "float", need: true },
          height: { t: "float", need: true },
        },
      },
      font: { t: "enum", values: FONTS },
      fontSize: { t: "float" },
      textColor: { t: "int" },
      align: { t: "enum", values: ALIGNS },
    },
  },
  mindMap: {
    t: "object",
    of: {
      nodes: {
        t: "items",
        keyed: true,
        of: {
          id: { t: "string", need: true },
          x: { t: "float", need: true },
          y: { t: "float", need: true },
          width: { t: "float" },
          height: { t: "float" },
          shape: { t: "enum", values: ["rectangle", "oval"] },
          text: { t: "string" },
          ink: { t: "items", of: STROKE, keyed: true },
          colorId: { t: "string" },
          customColor: { t: "int" },
          fontSize: { t: "float" },
          font: { t: "enum", values: FONTS },
          bold: { t: "bool" },
          italic: { t: "bool" },
          align: { t: "enum", values: ALIGNS },
          textColor: { t: "int" },
          collapsed: { t: "bool" },
        },
      },
      edges: {
        t: "items",
        keyed: true,
        of: {
          id: { t: "string", need: true },
          fromId: { t: "string", need: true },
          toId: { t: "string", need: true },
        },
      },
      viewX: { t: "float" },
      viewY: { t: "float" },
      zoom: { t: "float" },
    },
  },
};

const DROP = Symbol("drop");
type Cleaned = Json | undefined | typeof DROP;

function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}

/** Czysta wartość pola; undefined - pole znika (aplikacja weźmie domyślną); DROP - rzecz wypada. */
function cleanValue(value: unknown, spec: Spec & { need?: boolean }, previous: unknown): Cleaned {
  const fallback = (req: Json | undefined): Cleaned =>
    spec.need ? DROP : req !== undefined ? req : undefined;
  switch (spec.t) {
    case "string":
      return typeof value === "string" ? value : fallback(spec.req);
    case "int":
      return typeof value === "number" && Number.isInteger(value) && value >= INT_MIN && value <= INT_MAX
        ? value
        : fallback(spec.req);
    case "long":
      return typeof value === "number" && Number.isSafeInteger(value) ? value : fallback(spec.req);
    case "float":
      return typeof value === "number" && Number.isFinite(value) && Math.abs(value) < FLOAT_MAX
        ? value
        : fallback(spec.req);
    case "bool":
      return typeof value === "boolean" ? value : undefined;
    case "enum":
      if (typeof value === "string" && spec.values.includes(value)) return value;
      if (value === null && spec.nullable) return null;
      // Wartość z nowszej aplikacji zostaje, póki nikt jej nie ruszył.
      if (value !== undefined && same(value, previous)) return value as Json;
      return fallback(spec.req);
    case "strings":
      return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : undefined;
    case "floats": {
      if (!Array.isArray(value)) return undefined;
      // Punkt kreski to sześć liczb. Punkt z czymkolwiek innym w środku albo
      // urwany na końcu wypada w całości - inaczej reszta przesunęłaby się
      // o jedno pole (x stałby się y, nacisk czasem).
      const ok = (entry: unknown) => typeof entry === "number" && Number.isFinite(entry) && Math.abs(entry) < FLOAT_MAX;
      if (value.length % 6 === 0 && value.every(ok)) return value as number[];
      const kept: number[] = [];
      for (let i = 0; i + 6 <= value.length; i += 6) {
        const point = value.slice(i, i + 6);
        if (point.every(ok)) kept.push(...(point as number[]));
      }
      return kept;
    }
    case "items":
      return Array.isArray(value) ? cleanItems(value, spec.of, Boolean(spec.keyed), previous) : spec.req;
    case "object":
      if (value === null || value === undefined) return value === null ? null : undefined;
      if (!isObj(value)) return undefined;
      return cleanObject(value, spec.of, isObj(previous) ? previous : null) ?? undefined;
  }
}

function cleanObject(value: Obj, fields: Fields, previous: Obj | null): Obj | null {
  if (previous && same(value, previous)) return value;
  const result: Obj = {};
  for (const [key, entry] of Object.entries(value)) {
    if (key === "__proto__" || key === "constructor" || key === "prototype") continue;
    const spec = fields[key];
    // Pola spoza modelu aplikacja pomija (ignoreUnknownKeys) - zostają.
    if (!spec) {
      result[key] = entry;
      continue;
    }
    const cleaned = cleanValue(entry, spec, previous?.[key]);
    if (cleaned === DROP) return null;
    if (cleaned !== undefined) result[key] = cleaned;
  }
  for (const [key, spec] of Object.entries(fields)) {
    if (key in result) continue;
    if (spec.need) return null;
    // Pole wymagane bez wartości domyślnej w aplikacji - dostaje zastępczą.
    const req = "req" in spec ? spec.req : undefined;
    if (req !== undefined) result[key] = req;
  }
  return result;
}

function cleanItems(list: unknown[], fields: Fields, keyed: boolean, previous: unknown): Json[] {
  const before = new Map<string, unknown>();
  if (keyed && Array.isArray(previous)) {
    for (const entry of previous) {
      if (isObj(entry) && typeof entry.id === "string") before.set(entry.id, entry);
    }
  }
  const seen = new Set<string>();
  const result: Json[] = [];
  for (const entry of list) {
    if (!isObj(entry)) continue;
    const id = typeof entry.id === "string" ? entry.id : null;
    // Ten sam identyfikator dwa razy psułby scalanie na żywo w aplikacji.
    if (keyed && id !== null) {
      if (seen.has(id)) continue;
      seen.add(id);
    }
    const cleaned = cleanObject(entry, fields, id !== null ? ((before.get(id) as Obj) ?? null) : null);
    if (cleaned) result.push(cleaned);
  }
  return result;
}

/**
 * Dokument notatki, który aplikacja odczyta. `previous` to wersja zapisana
 * dotąd (z niej przechodzi bez zmian to, czego nikt nie ruszał), `kind` -
 * rodzaj notatki z bazy (handwritten / text / mindmap). Dokumentu, w którym
 * nie ma czego ratować, nie ma - wtedy null.
 */
export function appSafeDocument(next: unknown, previous: unknown, kind: string): Obj | null {
  if (!isObj(next)) return null;
  const before = isObj(previous) ? previous : null;
  const forced: Obj = { ...next, kind };
  // Identyfikator i wersja formatu zostają te, które notatka już miała.
  if (before && typeof before.id === "string") forced.id = before.id;
  if (before && typeof before.format === "number") forced.format = before.format;
  else if (typeof forced.format !== "number" || forced.format !== 1) forced.format = 1;
  return cleanObject(forced, DOCUMENT, before);
}

/** Rodzaj notatki z bazy (HANDWRITTEN...) jako nazwa w content.json, albo null dla kodu. */
export function documentKind(noteKind: string): string | null {
  switch (noteKind) {
    case "HANDWRITTEN":
      return "handwritten";
    case "TEXT":
      return "text";
    case "MINDMAP":
      return "mindmap";
    default:
      return null;
  }
}

/**
 * content.json zbudowany przez stronę, przepuszczony przez sito. Gdy nie ma
 * czego ratować (nie powinno się zdarzyć - budują go nasze funkcje), zostaje
 * jak był.
 */
export function safeContent(document: Obj, existing: unknown, kind: string): string {
  return JSON.stringify(appSafeDocument(document, existing ?? null, kind) ?? document);
}
