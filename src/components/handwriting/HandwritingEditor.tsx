"use client";

import { BackField } from "@/components/BackField";
import { NewNoteFolderField } from "@/components/NewNoteFolderField";
import type { NewNoteFolder } from "@/lib/new-note-folder";
import {
  startTransition,
  useActionState,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  beginStroke,
  DARK_INK_COLOR,
  DEFAULT_INK_COLOR,
  emptyPage,
  type HandwritingBody,
} from "@/lib/handwriting-note";
import {
  argbColor,
  argbFromHex,
  attachmentUrl,
  displayInkColor,
  eraseStrokeFragment,
  hexFromArgb,
  packStrokePoint,
  strokePath,
  strokeHitsCircle,
  type Image,
  type NoteDocument,
  type Page,
  type Stroke,
  type TextBox,
} from "@/lib/document";
import {
  dragShapeHandle,
  fitShapeTo,
  isOpenShape,
  rotateShapeTo,
  shapeBigEnough,
  shapeCenter,
  shapeHandles,
  shapeHits,
  type Shape,
  type ShapeKind,
} from "@/lib/shapes";
import { MAX_CUSTOM_COLORS, readPalette, savePalette } from "@/lib/palette";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { MenuHeading, ToolbarMenu } from "@/components/ToolbarMenu";
import { Icon, type IconName } from "@/components/Icon";
import { useWords } from "@/components/LanguageProvider";
import {
  changeOwnColour,
  ownColourSlot,
  ownColourSlotHint,
  tooManyOwnColours,
  type Words,
} from "@/lib/i18n";
import { SaveStatus } from "@/components/SaveStatus";
import { SizeInput } from "@/components/SizeInput";
import { safeAction } from "@/components/safe-action";
import { useAutosave } from "@/components/useAutosave";
import { useSavedNote } from "@/components/useSavedNote";
import { useLiveNote } from "@/components/useLiveNote";
import { LivePresence } from "@/components/LivePresence";
import type { Json } from "@/lib/live/merge";
import { TITLE_LIMIT } from "@/lib/note-title";
import {
  PAGE_GAP,
  blankPageLike,
  edgePoint,
  fitHeightsToContent,
  grownPages,
  insidePage,
  pageHeight,
  pageWidth,
} from "@/lib/handwriting/pages";
import {
  PAGE_FIT,
  SCREEN_FIT,
  clampView,
  currentPage,
  deskLayout,
  fitWidthView,
  fitWidthZoom,
  frameToDesk,
  pageAtDeskY,
  viewShowingPage,
  wheelZoomFactor,
  zoomAround,
  type DeskLayout,
  type View,
} from "@/lib/handwriting/view";
import {
  ItemMarks,
  ShapeMark,
  SheetPage,
  StrokeMark,
  textBoxStyle,
} from "@/components/handwriting/SheetPage";
import {
  CLIP_KEY,
  CLIP_STORE_LIMIT,
  PasteSpots,
  clipFor,
  freshIds,
  idsOf,
  itemsOutline,
  landing,
  makeClip,
  parseClip,
  pasteOffset,
  pickAll,
  pickInLasso,
  pickedCount,
  pickedItems,
  replaceItems,
  translateItems,
  withItems,
  withoutPicked,
  type Box,
  type Clip,
  type Items,
  type Selection,
} from "@/lib/handwriting/selection";
import {
  DEFAULT_PEN_PREFS,
  ERASER_RADII,
  HIGHLIGHTER_WIDTHS,
  PEN_PREFS_KEY,
  PEN_WIDTHS,
  parsePenPrefs,
  pressureOutlinePath,
  stepIn,
  strokeLook,
  type PenKind,
  type PenPrefs,
} from "@/lib/handwriting/ink";
import { EditHistory, applyChange, diffPages } from "@/lib/handwriting/history";

/*
  Edytor notatki odręcznej na stronie - pulpit jak tablica (Canva, Whiteboard)
  i jak kartki w aplikacji.

  Strony leżą jedna pod drugą na pulpicie, który się przesuwa i przybliża:
  Ctrl + kółko (albo szczypanie na gładziku i ekranie dotykowym), Ctrl +/−/0,
  kółko i Shift + kółko przesuwają, a spacja albo środkowy przycisk myszy
  łapią kartkę „ręką". Przycisk w rogu otwiera pulpit na cały ekran.

  Dokument zostaje ten sam co w aplikacji (content.json): edytor nie dokłada
  pól ani nowych wartości, których obecna aplikacja by nie zrozumiała.
*/

type ActionResult = {
  error?: string;
  success?: string;
  version?: number;
  noteId?: string;
  attachment?: { name: string };
  /** Zapis odbił się od nowszej wersji - patrz useLiveNote. */
  conflict?: boolean;
};

/** Część notatki odręcznej, którą edytor scala na żywo. */
type InkPiece = { title: string; pages: Page[]; background: string };

function inkPiece(document: Json): InkPiece | null {
  if (!document || typeof document !== "object" || Array.isArray(document)) return null;
  const note = document as unknown as NoteDocument;
  const pages = note.handwriting?.pages;
  return {
    title: note.title ?? "",
    pages: pages && pages.length > 0 ? pages : [emptyPage()],
    background: note.handwriting?.background ?? "lined",
  };
}
type Action = (previous: ActionResult, data: FormData) => Promise<ActionResult>;

/** „select" nie rysuje - służy do przesuwania wstawionych zdjęć. „hand" przesuwa pulpit. */
type Tool = "pen" | "highlighter" | "eraser" | "lasso" | "text" | "select" | "shapes" | "hand";

type Point = { x: number; y: number };

/** Rodzaje kształtów w kolejności paska, razem z nazwą i ikoną. */
function shapeKinds(words: Words): { id: ShapeKind; label: string; icon: IconName }[] {
  return [
    { id: "line", label: words.shapeLine, icon: "horizontal_rule" },
    { id: "arrow", label: words.shapeArrow, icon: "arrow_outward" },
    { id: "rect", label: words.shapeRect, icon: "crop_square" },
    { id: "round_rect", label: words.shapeRoundRect, icon: "rounded_corner" },
    { id: "ellipse", label: words.shapeEllipse, icon: "circle" },
    { id: "triangle", label: words.shapeTriangle, icon: "change_history" },
    { id: "diamond", label: words.shapeDiamond, icon: "diamond" },
    { id: "star", label: words.shapeStar, icon: "star" },
  ];
}

/** Co robi wskaźnik z kształtem: rysuje nowy, przesuwa, rozciąga albo obraca. */
type ShapeDrag =
  | { what: "draw"; startX: number; startY: number; template: Shape }
  | { what: "move"; id: string; grabX: number; grabY: number; base: Shape }
  | { what: "handle"; id: string; index: number; base: Shape }
  | { what: "rotate"; id: string; base: Shape };

/**
 * Jeden gest na pulpicie - od przyłożenia do oderwania. Gest pamięta stronę
 * (po identyfikatorze), na której się zaczął: kreska ciągnięta na sąsiednią
 * kartkę kończy się na brzegu swojej, jak w aplikacji.
 */
type Gesture =
  | { kind: "pan"; pointer: number; lastX: number; lastY: number }
  | { kind: "pinch"; distance: number; center: Point; view: View }
  /** Po szczypaniu: palec, który został na ekranie, niczego już nie robi. */
  | { kind: "rest" }
  | {
      kind: "draw";
      pointer: number;
      pageId: string;
      /** null, dopóki pisak nie wjedzie na kartkę. */
      stroke: Stroke | null;
      settings: { tool: string; color: number; size: number; input: string };
      startedAt: number;
      /** Ostatni punkt poza kartką - z niego liczymy wejście na brzeg. */
      outside: Point | null;
      /** Ostatni punkt na kartce - z niego liczymy wyjście. */
      last: Point;
    }
  | { kind: "erase"; pointer: number; pageId: string }
  /** Obrysowywanie lassem - punkty w układzie strony. */
  | { kind: "lasso"; pointer: number; pageId: string; points: number[] }
  /** Pole tekstowe: przesuwanie albo rozciąganie (w trakcie edycji pola). */
  | { kind: "text"; pointer: number; pageId: string; id: string; what: "move" | "resize"; start: Point; base: TextBox; moved: boolean }
  /** Przeciąganie zaznaczenia: rzeczy sprzed gestu i przesunięcie od jego początku. */
  | { kind: "drag"; pointer: number; pageId: string; start: Point; items: Items; dx: number; dy: number }
  | { kind: "shape"; pointer: number; pageId: string; drag: ShapeDrag }
  | {
      kind: "image";
      pointer: number;
      pageId: string;
      imageId: string;
      what: "move" | "resize";
      ox: number;
      oy: number;
    };

function newId(prefix: string): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function penColours(words: Words): { id: string; label: string; color: number }[] {
  return [
    { id: "ink", label: words.penInk, color: DEFAULT_INK_COLOR },
    { id: "teal", label: words.penTeal, color: argbColor(15, 107, 92) },
    { id: "burgundy", label: words.penBurgundy, color: argbColor(166, 57, 46) },
    { id: "blue", label: words.penBlue, color: argbColor(40, 80, 160) },
    { id: "highlighter", label: words.penHighlighter, color: argbColor(255, 230, 80, 120) },
  ];
}

/** Świeży slot na własny kolor - biały, dopóki się go nie pomaluje. */
const BLANK_SLOT = argbColor(255, 255, 255);

/** Zamienia samo krycie w gotowej barwie, zostawiając odcień bez zmian. */
function withOpacity(color: number, opacity: number): number {
  const alpha = Math.round(Math.min(1, Math.max(0.05, opacity)) * 255);
  return ((alpha << 24) | ((color >>> 0) & 0xffffff)) | 0;
}

function opacityOf(color: number): number {
  return ((color >>> 24) & 0xff) / 255;
}

/*
  In the dark theme the sheet is dark, so writing with the default ink
  (#23211d) would be invisible. The editor watches the theme and stores the
  dark-theme ink instead - the same rule as defaultInk in the tablet app.
  Displayed colours go through displayInkColor, so old strokes stay readable
  in both themes either way.

  Motyw ma dwa źródła: ustawienie systemu i wybór z nagłówka (data-theme na
  <html>). Pierwszego pilnuje matchMedia, drugiego obserwator atrybutu.
*/
function useDarkTheme(): boolean {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const compute = () => {
      const forced = document.documentElement.dataset.theme;
      setDark(forced ? forced === "dark" : media.matches);
    };
    compute();
    media.addEventListener("change", compute);

    const watcher = new MutationObserver(compute);
    watcher.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    return () => {
      media.removeEventListener("change", compute);
      watcher.disconnect();
    };
  }, []);

  return dark;
}


/** Zapas wokół kształtu przy klikaniu, w pikselach ekranu. */
const SHAPE_TAP_PX = 8;

/** Promień uchwytu przy wziętym kształcie albo zdjęciu, w pikselach ekranu. */
const HANDLE_PX = 7;

/** Uchwyt łapie się z takiej odległości (palcem trudniej trafić w kółko). */
const HANDLE_REACH_PX = 14;

/** O tyle uchwyt obrotu odsuwa się nad górną krawędź, w pikselach ekranu. */
const ROTATE_GAP_PX = 28;

/** Krok przycisków przybliżenia i skrótów Ctrl +/−. */
const ZOOM_STEP = 1.2;

/** Drgnięcia ręki mniejsze niż tyle pikseli ekranu nie dokładają punktu kreski. */
const MIN_SAMPLE_PX = 0.6;

/** Pole do pisania albo lista - tam klawisze należą do nich, nie do pulpitu. */
function typingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  if (tag === "TEXTAREA" || tag === "SELECT") return true;
  if (tag !== "INPUT") return false;
  const type = (target as HTMLInputElement).type;
  return !["button", "checkbox", "radio", "range", "color", "submit", "reset", "file"].includes(type);
}

/**
 * Spis skrótów do okienka „Skróty klawiszowe": klawisze i co robią. Klawisze
 * to lista - „+" i „/" stoją między nimi jako zwykły tekst, reszta w <kbd>.
 */
/** Klawisze wiersza podzielone na skróty - przy każdym „/". */
function combos(keys: string[]): string[][] {
  const groups: string[][] = [[]];
  for (const key of keys) {
    if (key === "/") groups.push([]);
    else groups[groups.length - 1].push(key);
  }
  return groups.filter((group) => group.length > 0);
}

function shortcutRows(words: Words): [string[], string][] {
  return [
    [["P", "F", "O", "D"], words.scPens],
    [["M", "E", "L", "T", "S", "V", "H"], words.scTools],
    [["Ctrl", "+", "C", "/", "X", "/", "V"], words.scClipboard],
    [["Ctrl", "+", "A"], words.scSelectAll],
    [["←", "↑", "→", "↓"], words.scNudge],
    [["E", "E"], words.scEraserMode],
    [["Ctrl", "+", "Z"], words.undoLastThing],
    [["Ctrl", "+", "Shift", "+", "Z", "/", "Ctrl", "+", "Y"], words.redoWord],
    [["[", "/", "]"], words.scSize],
    [["Delete"], words.scDelete],
    [["Esc"], words.scEscape],
    [["Ctrl", "+", words.keyWheel], words.scZoom],
    [["Ctrl", "+", "=", "/", "−", "/", "0"], words.scZoomKeys],
    [[words.keySpace, "/", words.keyMiddleButton], words.scPan],
    [["PageUp", "/", "PageDown"], words.scPages],
    [["Ctrl", "+", "S"], words.save],
    [["?"], words.shortcutsWord],
  ];
}

/** Ścieżka kreski w trakcie pisania - ta sama, co narysuje potem kartka. */
function draftPathOf(stroke: Stroke): string {
  const look = strokeLook(stroke);
  return look.pressure ? pressureOutlinePath(stroke.points ?? [], look.width) : strokePath(stroke);
}

/**
 * Kreska w trakcie pisania. Atrybut „d" ustawia edytor sam, raz na klatkę -
 * React go nie dotyka, więc przerysowanie edytora w trakcie pisania niczego
 * nie cofa.
 */
function DraftMark({
  stroke,
  pathRef,
}: {
  stroke: Stroke;
  pathRef: React.MutableRefObject<SVGPathElement | null>;
}) {
  const look = strokeLook(stroke);
  const attach = useCallback(
    (element: SVGPathElement | null) => {
      pathRef.current = element;
      if (element) element.setAttribute("d", draftPathOf(stroke));
    },
    [stroke, pathRef],
  );
  if (look.pressure) {
    return <path ref={attach} fill={displayInkColor(stroke.color)} stroke="none" />;
  }
  return (
    <path
      ref={attach}
      fill="none"
      stroke={displayInkColor(stroke.color)}
      strokeWidth={look.width}
      strokeOpacity={look.opacity}
      strokeDasharray={look.dash}
      strokeLinecap={look.cap}
      strokeLinejoin="round"
      className={look.highlighter ? "stroke-highlighter" : undefined}
    />
  );
}

/** Pole tekstowe z kliknięcia - wymiary jak addTextBox w aplikacji. */
const TEXT_BOX_WIDTH = 220;
const TEXT_BOX_HEIGHT = 44;
/** Wielkości pisma w polu: od 10 do 48, jak w aplikacji. */
const TEXT_SIZES = [10, 12, 14, 16, 18, 20, 24, 28, 32, 40, 48];

type TextStyle = {
  font: string;
  fontSize: number;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  align: string;
  background: boolean;
};
const DEFAULT_TEXT_STYLE: TextStyle = {
  font: "body",
  fontSize: 14,
  bold: false,
  italic: false,
  underline: false,
  align: "left",
  background: false,
};

function selectedSummary(words: Words, count: number): string {
  return words.selectedCount.replace("{n}", String(count));
}

/**
 * Grubość na pasku: sama kreska tej grubości - co się wybiera, widać od razu,
 * a liczba jest w podpowiedzi.
 */
function WidthButton({
  value,
  label,
  on,
  onPick,
}: {
  value: number;
  label: string;
  on: boolean;
  onPick: () => void;
}) {
  return (
    <button
      type="button"
      className={`compact icon-only hw-width${on ? " on" : ""}`}
      title={label}
      aria-label={label}
      aria-pressed={on}
      onClick={onPick}
    >
      <span className="hw-width-line" style={{ height: Math.max(1, Math.min(14, value)) }} />
    </button>
  );
}

function confirmRemovePage(words: Words, number: number): string {
  return words.confirmRemovePage.replace("{n}", String(number));
}

/** Palec przesuwa kartkę zamiast pisać - wybór zostaje w przeglądarce. */
const FINGER_KEY = "kajet-hw-finger";

export function HandwritingEditor({
  action,
  uploadAction,
  noteId,
  version,
  title,
  initial,
  autoSave = true,
  submitLabel,
  newNoteFolder,
  attachments = [],
  token,
}: {
  action: Action;
  /** Wysyłka zdjęcia prosto z paska - ta sama akcja co „Pliki przy notatce". */
  uploadAction?: Action;
  noteId?: string;
  version?: number;
  title: string;
  initial: HandwritingBody;
  /** Ustawienie konta: kartka zapisuje się sama po pauzie w rysowaniu. */
  autoSave?: boolean;
  submitLabel: string;
  /**
   * Tylko przy zakładaniu notatki: wybór folderu, w którym ma powstać.
   * Znika po pierwszym zapisie - dalej folder zmienia się w bibliotece.
   */
  newNoteFolder?: NewNoteFolder;
  /** Pliki przy notatce - z nich bierzemy zdjęcia do wstawienia na stronę. */
  attachments?: { name: string; mime: string }[];
  /** Odnośnik do udostępnienia - zdjęcia idą wtedy jego trasą, nie właściciela. */
  token?: string;
}) {
  const words = useWords();
  const darkTheme = useDarkTheme();
  // safeAction: zapis, który nie doszedł do serwera (stara karta po wdrożeniu,
  // zerwane łącze), wraca jako zwykły błąd zamiast zabierać kartkę z ekranem.
  const [state, submit, busy] = useActionState<ActionResult, FormData>(
    safeAction(action, { error: words.saveLost }, { error: words.saveOutdated }),
    {},
  );
  // Strony z atramentem pod dolną krawędzią wydłuża efekt niżej, przy autozapisie.
  const [pages, setPages] = useState<Page[]>(initial.pages);
  const pagesRef = useRef(pages);
  pagesRef.current = pages;
  const [noteTitle, setNoteTitle] = useState(title);
  const [background, setBackground] = useState(initial.background);
  const [tool, setTool] = useState<Tool>("pen");
  const [color, setColor] = useState(DEFAULT_INK_COLOR);
  /*
    Pisak jak w aplikacji: rodzaj pióra, osobne grubości pióra i zakreślacza,
    gumka (promień, kawałek czy cała kreska). Zostaje w przeglądarce między
    notatkami - pierwszy render ma domyślne, żeby nie wywrócić uwodnienia.
  */
  const [pen, setPen] = useState<PenPrefs>(DEFAULT_PEN_PREFS);
  useEffect(() => {
    setPen(parsePenPrefs(window.localStorage.getItem(PEN_PREFS_KEY)));
  }, []);
  function updatePen(patch: Partial<PenPrefs>) {
    setPen((current) => {
      const next = { ...current, ...patch };
      window.localStorage.setItem(PEN_PREFS_KEY, JSON.stringify(next));
      return next;
    });
  }
  // Pytanie o usunięcie strony.
  const [askingRemove, setAskingRemove] = useState<string | null>(null);

  /*
    Lasso: zaznaczenie (identyfikatory rzeczy na jednej stronie), obrys w
    trakcie rysowania i zaznaczenie w locie, gdy się je przeciąga. Schowek
    leży w pamięci karty i w localStorage - da się wkleić w innej notatce.
  */
  const [selection, setSelection] = useState<Selection | null>(null);
  const [lasso, setLasso] = useState<{ pageId: string; points: number[] } | null>(null);
  const [dragging, setDragging] = useState<{ pageId: string; items: Items; dx: number; dy: number } | null>(null);
  const draggedIds = useMemo(
    () => (dragging ? new Set(Object.values(idsOf(dragging.items)).flat()) : null),
    [dragging?.items], // eslint-disable-line react-hooks/exhaustive-deps
  );

  /*
    Pola tekstowe (TextBoxElement z aplikacji). Edytowane pole ma na sobie
    zwykłe pole do pisania, które siedzi na kartce i skaluje się razem z nią,
    a kartka chowa wtedy jego statyczny rysunek. Cała edycja jednego pola -
    pisanie, krój, przesunięcie - to jeden krok historii.
  */
  const [activeText, setActiveText] = useState<{ pageId: string; id: string } | null>(null);
  const activeTextIds = useMemo(() => (activeText ? new Set([activeText.id]) : null), [activeText]);
  const textAreaRef = useRef<HTMLTextAreaElement | null>(null);
  const [textStyle, setTextStyle] = useState<TextStyle>(DEFAULT_TEXT_STYLE);
  const clip = useRef<Clip | null>(null);
  const [clipReady, setClipReady] = useState(false);
  const pasteSpots = useRef(new PasteSpots());
  useEffect(() => {
    setClipReady(parseClip(window.localStorage.getItem(CLIP_KEY)) !== null);
  }, []);
  // Kreska i kształt, które właśnie powstają - każde na swojej stronie.
  const [draft, setDraft] = useState<{ pageId: string; stroke: Stroke } | null>(null);
  const [draftShape, setDraftShape] = useState<{ pageId: string; shape: Shape } | null>(null);
  // Własne kolory - każdy w swoim slocie na pasku. Leżą w ciasteczku, więc
  // przeżywają zamknięcie karty i są te same przy każdej notatce. Pierwszy
  // render musi być pusty: różnica między serwerem a przeglądarką wywaliłaby
  // uwodnienie Reacta.
  const [customColors, setCustomColors] = useState<number[]>([]);
  // Slot, który akurat malujemy paletą. null = stoimy na barwie gotowej.
  const [activeSlot, setActiveSlot] = useState<number | null>(null);

  useEffect(() => {
    const saved = readPalette();
    if (saved.length > 0) setCustomColors(saved);
  }, []);

  // Zdjęcie zaznaczone na stronie - można je przesuwać i skalować.
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  // Kształty: co się rysuje i co jest wzięte do poprawek.
  const [shapeKind, setShapeKind] = useState<ShapeKind>("rect");
  const [shapeFilled, setShapeFilled] = useState(false);
  const [squareLock, setSquareLock] = useState(false);
  const [selectedShape, setSelectedShape] = useState<string | null>(null);
  // Shift na klawiaturze i drugi palec na ekranie znaczą to samo co blokada.
  const shiftDown = useRef(false);
  const secondPointer = useRef(false);
  /*
    Historia zmian: cofnij i ponów jak w aplikacji, po identyfikatorach -
    cofnięcie nie rusza tego, co w tym czasie dopisał ktoś inny.
  */
  const history = useRef(new EditHistory());
  const [historyState, setHistoryState] = useState({ undo: false, redo: false });
  // Strony z chwili, w której zaczął się gest - do historii idzie całość gestu.
  const gestureStart = useRef<Page[] | null>(null);
  // Okienko ze skrótami klawiszowymi.
  const [showShortcuts, setShowShortcuts] = useState(false);
  // Pytanie o wyczyszczenie strony - własne okno zamiast window.confirm.
  const [askingClear, setAskingClear] = useState<string | null>(null);

  // Zdjęcia wysłane przed chwilą prosto z paska. Spis z serwera przychodzi
  // razem ze stroną, więc świeżo wysłanego pliku by w nim jeszcze nie było.
  const [justSent, setJustSent] = useState<string[]>([]);
  const pictures = [
    ...attachments.filter(
      (file) =>
        file.mime.startsWith("image/") || /\.(png|jpe?g|webp|gif|bmp|avif)$/i.test(file.name),
    ),
    ...justSent
      .filter((name) => !attachments.some((file) => file.name === name))
      .map((name) => ({ name, mime: "image/*" })),
  ];

  // --- Pulpit: kadr, pełny ekran, palec ---

  const rootRef = useRef<HTMLFormElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const eraserRingRef = useRef<HTMLDivElement | null>(null);
  const layout = useMemo(() => deskLayout(pages), [pages]);
  const layoutRef = useRef<DeskLayout>(layout);
  layoutRef.current = layout;
  const [frame, setFrame] = useState({ width: 0, height: 0 });
  const frameSizeRef = useRef(frame);
  const [view, setViewState] = useState<View | null>(null);
  const viewRef = useRef<View | null>(null);
  /** Człowiek sam przybliżył - zmiana rozmiaru ramki nie dopasowuje już kartki od nowa. */
  const manualZoom = useRef(false);
  const [fullscreen, setFullscreen] = useState(false);
  const fullscreenRef = useRef(fullscreen);
  /**
   * Granice kadru. Na pełnym ekranie kartkę wolno przesuwać też w bok (jak
   * tablicę w Whiteboard); poza nim jeździ tylko w pionie, chyba że jest
   * przybliżona ponad szerokość ramki. Wyjście z pełnego ekranu i tak
   * dopasowuje kartkę na nowo (pomiar ramki niżej), więc boczne przesunięcie
   * znika razem z pełnym ekranem.
   */
  const clampFor = useCallback(
    (next: View, desk: DeskLayout, width: number, height: number) =>
      clampView(next, desk, width, height, fullscreenRef.current),
    [],
  );
  fullscreenRef.current = fullscreen;
  const browserFullscreen = useRef(false);
  const [spaceHeld, setSpaceHeld] = useState(false);
  const spaceRef = useRef(false);
  const [fingerPans, setFingerPans] = useState(false);
  const fingerChosen = useRef(false);
  const [touchScreen, setTouchScreen] = useState(false);
  const gesture = useRef<Gesture | null>(null);
  const touches = useRef(new Map<number, Point>());
  const [panning, setPanning] = useState(false);

  const setView = useCallback((next: View) => {
    viewRef.current = next;
    setViewState(next);
  }, []);

  /** Kadr po zmianie, przycięty do granic pulpitu. */
  const moveView = useCallback(
    (next: View) => {
      const size = frameSizeRef.current;
      setView(clampFor(next, layoutRef.current, size.width, size.height));
    },
    [setView, clampFor],
  );

  useEffect(() => {
    setTouchScreen(navigator.maxTouchPoints > 0);
    const stored = window.localStorage.getItem(FINGER_KEY);
    if (stored === "pan" || stored === "draw") {
      fingerChosen.current = true;
      setFingerPans(stored === "pan");
    }
  }, []);

  function toggleFinger() {
    const next = !fingerPans;
    fingerChosen.current = true;
    setFingerPans(next);
    window.localStorage.setItem(FINGER_KEY, next ? "pan" : "draw");
  }

  // Rozmiar ramki: pierwsze dopasowanie kartki i każda zmiana okna.
  useLayoutEffect(() => {
    const element = frameRef.current;
    if (!element) return;
    const measure = () => {
      const width = element.clientWidth;
      const height = element.clientHeight;
      if (width === 0 || height === 0) return;
      const previous = frameSizeRef.current;
      frameSizeRef.current = { width, height };
      setFrame({ width, height });
      const current = viewRef.current;
      const desk = layoutRef.current;
      const mode = fullscreenRef.current ? SCREEN_FIT : PAGE_FIT;
      if (!current) {
        setView(clampFor(fitWidthView(desk, width, 0, mode), desk, width, height));
        return;
      }
      if (previous.width === width && previous.height === height) return;
      if (manualZoom.current) {
        setView(clampFor(current, desk, width, height));
        return;
      }
      // Dopasowanie do nowej szerokości, z tym samym miejscem kartki u góry.
      const zoom = fitWidthZoom(desk, width, mode);
      const top = frameToDesk(current, 0, 0).y;
      // Nad pierwszą stroną zostaje tylko margines trybu: na pełnym ekranie
      // żaden - kartka zaczyna się od razu pod paskiem.
      const y = top < 0 ? mode.margin : -top * zoom;
      setView(clampFor({ zoom, x: (width - desk.width * zoom) / 2, y }, desk, width, height));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [setView, clampFor]);

  // Pulpit urósł albo zmalał (doszła strona, ktoś skasował stronę) - kadr
  // zostaje, tylko pilnujemy granic.
  useEffect(() => {
    const current = viewRef.current;
    if (!current) return;
    const size = frameSizeRef.current;
    const clamped = clampFor(current, layout, size.width, size.height);
    if (clamped.x !== current.x || clamped.y !== current.y) setView(clamped);
  }, [layout, setView, clampFor]);

  const zoomBy = useCallback(
    (factor: number, at?: Point) => {
      const current = viewRef.current;
      if (!current) return;
      const size = frameSizeRef.current;
      manualZoom.current = true;
      moveView(zoomAround(current, factor, at?.x ?? size.width / 2, at?.y ?? size.height / 2));
    },
    [moveView],
  );

  const fitWidth = useCallback(() => {
    const current = viewRef.current;
    const size = frameSizeRef.current;
    const desk = layoutRef.current;
    manualZoom.current = false;
    if (!current) return;
    const index = currentPage(current, desk, size.height);
    const mode = fullscreenRef.current ? SCREEN_FIT : PAGE_FIT;
    const zoom = fitWidthZoom(desk, size.width, mode);
    // Środek ramki zostaje na tym samym miejscu kartki.
    const middle = frameToDesk(current, 0, size.height / 2).y;
    const fitted = {
      zoom,
      x: (size.width - desk.width * zoom) / 2,
      y: size.height / 2 - middle * zoom,
    };
    moveView(Number.isFinite(middle) ? fitted : fitWidthView(desk, size.width, index, mode));
  }, [moveView]);

  const actualSize = useCallback(() => {
    const current = viewRef.current;
    if (!current) return;
    zoomBy(1 / current.zoom);
  }, [zoomBy]);

  function showPage(index: number) {
    const current = viewRef.current;
    if (!current) return;
    moveView(viewShowingPage(current, layoutRef.current, index));
  }

  function enterFullscreen() {
    // Na pełnym ekranie kartka od razu zajmuje cały monitor - także wtedy,
    // gdy wcześniej była przybliżana ręcznie.
    manualZoom.current = false;
    fullscreenRef.current = true;
    setFullscreen(true);
    const element = document.documentElement;
    if (!document.fullscreenElement && element.requestFullscreen) {
      element
        .requestFullscreen()
        .then(() => {
          browserFullscreen.current = true;
        })
        .catch(() => {
          // Telefon albo przeglądarka bez trybu pełnoekranowego - zostaje
          // sama kartka na całe okno.
        });
    }
  }

  const leaveFullscreen = useCallback(() => {
    manualZoom.current = false;
    fullscreenRef.current = false;
    setFullscreen(false);
    if (document.fullscreenElement && browserFullscreen.current) {
      browserFullscreen.current = false;
      document.exitFullscreen().catch(() => {});
    }
  }, []);

  // Esc w przeglądarce zamyka jej pełny ekran - zamykamy wtedy i swój.
  useEffect(() => {
    const onChange = () => {
      if (!document.fullscreenElement && browserFullscreen.current) {
        browserFullscreen.current = false;
        manualZoom.current = false;
        fullscreenRef.current = false;
        setFullscreen(false);
      }
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  // Pod pulpitem na cały ekran strona nie może się przewijać.
  useEffect(() => {
    if (!fullscreen) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = before;
    };
  }, [fullscreen]);

  // Przejęcie kółka myszy. React wiesza onWheel biernie, więc preventDefault
  // działa tylko na zdarzeniu podpiętym ręcznie.
  useEffect(() => {
    const element = frameRef.current;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      const current = viewRef.current;
      if (!current) return;
      const box = element.getBoundingClientRect();
      const fx = event.clientX - box.left;
      const fy = event.clientY - box.top;
      if (event.ctrlKey || event.metaKey) {
        // Ctrl + kółko i szczypanie na gładziku (przeglądarka dokleja wtedy Ctrl).
        event.preventDefault();
        zoomBy(wheelZoomFactor(event.deltaY, event.deltaMode), { x: fx, y: fy });
        return;
      }
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? frameSizeRef.current.height : 1;
      let dx = event.deltaX * unit;
      let dy = event.deltaY * unit;
      if (event.shiftKey && dx === 0) {
        dx = dy;
        dy = 0;
      }
      const size = frameSizeRef.current;
      const next = clampFor(
        { ...current, x: current.x - dx, y: current.y - dy },
        layoutRef.current,
        size.width,
        size.height,
      );
      // Na granicy pulpitu kółko oddajemy stronie - da się zjechać niżej,
      // do plików i udostępniania. Na całym ekranie strony pod spodem nie ma.
      const moved = Math.abs(next.x - current.x) > 0.5 || Math.abs(next.y - current.y) > 0.5;
      if (moved || fullscreenRef.current) event.preventDefault();
      if (moved) setView(next);
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [zoomBy, setView, clampFor]);

  // --- Zapis i edycja na żywo ---

  // Autozapis jak w aplikacji: po pauzie w rysowaniu strona zapisuje się sama.
  const formRef = rootRef;
  const saved = useSavedNote({ noteId, version, state });

  const payload = useMemo(
    () =>
      JSON.stringify({
        pageMode: initial.pageMode,
        background,
        pages,
      }),
    [initial.pageMode, background, pages],
  );

  // Nowej notatki nie zakładamy, dopóki na kartce nic nie ma - inaczej samo
  // wejście na „nowa odręczna" zostawiałoby w bibliotece pustą notatkę.
  const autosaves =
    Boolean(saved.noteId) ||
    pages.some(
      (entry) =>
        (entry.strokes?.length ?? 0) > 0 ||
        (entry.shapes?.length ?? 0) > 0 ||
        (entry.images?.length ?? 0) > 0 ||
        (entry.texts?.length ?? 0) > 0,
    );
  /*
    Edycja na żywo: kreski, kształty i pola tekstowe dorysowane gdzie indziej
    (tablet, druga karta) pojawiają się na kartce bez odświeżania. Każda
    kreska ma swój identyfikator, więc scalanie nie gubi niczego.
  */
  const markAfterRender = useRef(false);
  const readPiece = (): InkPiece => ({ title: noteTitle, pages: pagesRef.current, background });
  const live = useLiveNote<InkPiece>({
    noteId: saved.noteId,
    token,
    version: saved.version,
    initial: { title, pages: initial.pages, background: initial.background },
    pieceOf: inkPiece,
    read: readPiece,
    write: (merged, info) => {
      setNoteTitle(merged.title);
      putPages(merged.pages);
      setBackground(merged.background);
      if (info.clean) markAfterRender.current = true;
    },
  });
  const baseVersion = Math.max(saved.version ?? 0, live.version ?? 0);

  const { dirty, markSent } = useAutosave({
    formRef,
    enabled: autosaves,
    auto: autoSave,
    busy,
    save: (data) => {
      live.sending(readPiece());
      startTransition(() => submit(data));
    },
    // Kartka z kreskami bywa gruba, a porównanie migawki kosztuje tyle, co
    // jej długość - sprawdzamy rzadziej niż przy tekście. Gdy ktoś jeszcze ma
    // kartkę otwartą, kreska ma do niego dojść od razu.
    tickMs: live.people.length > 0 ? 400 : 900,
    quietMs: live.people.length > 0 ? 400 : 1800,
  });

  /*
    Strony, którym atrament wystaje pod dolną krawędź (zapisał go tak dawny
    edytor na stronie), wydłużają się przy otwarciu - aplikacja przycina
    rysunek do kartki i tamtego pisma nie pokazywała. Naprawa idzie PO
    pierwszym zdjęciu stanu przez autozapis - inaczej autozapis wziąłby
    naprawioną kartkę za już zapisaną i nic by nie wysłał.
  */
  useEffect(() => {
    putPages(fitHeightsToContent(pagesRef.current));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!markAfterRender.current) return;
    markAfterRender.current = false;
    markSent();
  }, [pages, noteTitle, background, markSent]);

  useEffect(() => {
    if (state.conflict && live.status !== "off") live.resync();
  }, [state, live.status, live.resync]);
  const shownError = state.conflict && live.status !== "off" ? undefined : state.error;

  function saveNow() {
    const form = formRef.current;
    if (!form || busy) return;
    markSent();
    live.sending(readPiece());
    startTransition(() => submit(new FormData(form)));
  }

  /*
    Zdjęcie prosto z paska: plik leci tą samą drogą co załączniki, a zaraz po
    wysłaniu ląduje na bieżącej stronie. Formularza nie wolno włożyć
    w formularz, więc pole na plik jest bez nazwy, a akcję wołamy z ręcznie
    złożonym FormData.
  */
  const [uploadState, uploadSubmit, uploading] = useActionState<ActionResult, FormData>(
    safeAction(
      uploadAction ?? (async () => ({})),
      { error: words.requestLost },
      { error: words.requestOutdated },
    ),
    {},
  );
  const fileRef = useRef<HTMLInputElement | null>(null);
  const handledUpload = useRef<ActionResult | null>(null);

  useEffect(() => {
    const name = uploadState.attachment?.name;
    if (!name) return;
    if (handledUpload.current === uploadState) return;
    handledUpload.current = uploadState;
    setJustSent((list) => (list.includes(name) ? list : [...list, name]));
    insertImage(name);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uploadState]);

  function onPickFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Czyścimy od razu, żeby wybranie tego samego pliku drugi raz też zadziałało.
    event.target.value = "";
    if (!file || !saved.noteId) return;
    const data = new FormData();
    data.set("noteId", saved.noteId);
    data.set("file", file);
    data.set("name", file.name);
    startTransition(() => uploadSubmit(data));
  }

  // --- Strony i historia ---

  const pageIndexOf = (pageId: string) => pagesRef.current.findIndex((entry) => entry.id === pageId);

  /** Nowe strony: ref od razu (gesty czytają go między klatkami), stan do rysowania. */
  function putPages(next: Page[]) {
    if (next === pagesRef.current) return;
    pagesRef.current = next;
    setPages(next);
  }

  function refreshHistory() {
    setHistoryState({ undo: history.current.canUndo, redo: history.current.canRedo });
  }

  /** Zmiana kartki z wpisem do historii. */
  function edit(transform: (current: Page[]) => Page[]) {
    const before = pagesRef.current;
    const after = transform(before);
    if (after === before) return;
    putPages(after);
    if (history.current.record(diffPages(before, after))) refreshHistory();
  }

  /** Początek gestu, który zmienia kartkę po trochu (gumka, przesuwanie). */
  function beginEdit() {
    gestureStart.current = pagesRef.current;
  }

  /** Koniec takiego gestu - cały gest to jeden krok historii. */
  function finishEdit() {
    const start = gestureStart.current;
    gestureStart.current = null;
    if (!start) return;
    if (history.current.record(diffPages(start, pagesRef.current))) refreshHistory();
  }

  /** Zmiana strony w trakcie gestu - historia dostanie ją przy finishEdit. */
  function patchPage(pageId: string, transform: (current: Page) => Page) {
    putPages(pagesRef.current.map((entry) => (entry.id === pageId ? transform(entry) : entry)));
  }

  /**
   * Coś przybyło na stronę - kartka rośnie jak w aplikacji: przy dolnej
   * krawędzi ostatniej strony dochodzi nowa strona (A4) albo długa strona
   * wydłuża się o krok.
   */
  function addToPage(pageId: string, transform: (current: Page) => Page) {
    edit((list) => {
      const index = list.findIndex((entry) => entry.id === pageId);
      if (index < 0) return list;
      const next = list.map((entry, at) => (at === index ? transform(entry) : entry));
      return grownPages(next, index, initial.pageMode);
    });
  }

  function commitStroke(pageId: string, finished: Stroke) {
    addToPage(pageId, (current) => ({ ...current, strokes: [...(current.strokes ?? []), finished] }));
  }

  function addPage() {
    const list = pagesRef.current;
    edit((current) => [...current, blankPageLike(current[current.length - 1])]);
    // Kadr jedzie do nowej strony, gdy pulpit już ją zna.
    requestAnimationFrame(() => showPage(list.length));
  }

  function clearPage(pageId: string) {
    edit((list) =>
      list.map((entry) => (entry.id === pageId ? { ...entry, strokes: [], shapes: [] } : entry)),
    );
    setSelectedShape(null);
  }

  /**
   * Okno potwierdzenia znika razem z przyciskiem, który miał skupienie - bez
   * tego skupienie spadałoby na całą stronę i Ctrl+Z zaraz po „Usuń stronę"
   * nic by nie robiło.
   */
  function refocus() {
    requestAnimationFrame(() => rootRef.current?.focus({ preventScroll: true }));
  }

  /** Usuwa stronę razem z treścią (removePage w aplikacji). Ostatnia strona zostaje. */
  function removePage(pageId: string) {
    edit((list) => (list.length <= 1 ? list : list.filter((entry) => entry.id !== pageId)));
    setSelectedShape(null);
    setSelectedImage(null);
  }

  /** Po cofnięciu albo ponowieniu zaznaczenie nie może wskazywać rzeczy, której nie ma. */
  function forgetMissingSelection(list: Page[]) {
    if (selectedShape && !list.some((entry) => (entry.shapes ?? []).some((shape) => shape.id === selectedShape))) {
      setSelectedShape(null);
    }
    if (selectedImage && !list.some((entry) => (entry.images ?? []).some((image) => image.id === selectedImage))) {
      setSelectedImage(null);
    }
    // Zaznaczenie lassem po cofnięciu zostaje tylko z tym, co nadal leży na stronie.
    if (selection) {
      const page = list.find((entry) => entry.id === selection.pageId);
      const left = page ? { ...idsOf(pickedItems(page, selection)), pageId: page.id } : null;
      setSelection(left && pickedCount(left) > 0 ? left : null);
    }
  }

  function undo() {
    if (gesture.current) return;
    if (activeText) endTextEdit();
    const change = history.current.takeUndo();
    refreshHistory();
    if (!change) return;
    const next = applyChange(pagesRef.current, change, "undo");
    putPages(next);
    forgetMissingSelection(next);
  }

  function redo() {
    if (gesture.current) return;
    if (activeText) endTextEdit();
    const change = history.current.takeRedo();
    refreshHistory();
    if (!change) return;
    const next = applyChange(pagesRef.current, change, "redo");
    putPages(next);
    forgetMissingSelection(next);
  }

  /** Strona, która zajmuje środek ramki. */
  function pageNow(): number {
    const current = viewRef.current;
    if (!current) return 0;
    return currentPage(current, layoutRef.current, frameSizeRef.current.height);
  }

  // --- Współrzędne ---

  /**
   * Położenie ramki na ekranie. Pytanie przeglądarki o nie wymusza przeliczenie
   * układu, więc przy jednym zdarzeniu wskaźnika (z kilkunastoma punktami
   * rysika) pytamy raz.
   */
  const frameBox = useRef<{ at: number; left: number; top: number }>({ at: -1, left: 0, top: 0 });

  function framePoint(event: { clientX: number; clientY: number; timeStamp?: number }, fresh = false): Point {
    const stamp = event.timeStamp ?? -2;
    if (fresh || frameBox.current.at !== stamp) {
      const box = frameRef.current?.getBoundingClientRect();
      frameBox.current = { at: stamp, left: box?.left ?? 0, top: box?.top ?? 0 };
    }
    return { x: event.clientX - frameBox.current.left, y: event.clientY - frameBox.current.top };
  }

  /** Punkt ramki na punkt wskazanej strony (także poza nią). */
  function onPage(index: number, point: Point): Point {
    const current = viewRef.current ?? { x: 0, y: 0, zoom: 1 };
    const desk = frameToDesk(current, point.x, point.y);
    const placed = layoutRef.current.pages[index];
    return { x: desk.x - (placed?.left ?? 0), y: desk.y - (placed?.top ?? 0) };
  }

  /** To samo, dosunięte do kartki - dla kształtów, gumki i zdjęć. */
  function onPageClamped(index: number, point: Point): Point {
    const local = onPage(index, point);
    const page = pagesRef.current[index];
    return {
      x: Math.max(0, Math.min(pageWidth(page), local.x)),
      y: Math.max(0, Math.min(pageHeight(page), local.y)),
    };
  }

  function pageUnder(point: Point): number {
    const current = viewRef.current ?? { x: 0, y: 0, zoom: 1 };
    return pageAtDeskY(layoutRef.current, frameToDesk(current, point.x, point.y).y);
  }

  const zoom = view?.zoom ?? 1;

  // --- Gumka ---

  const eraserRadius = pen.eraserRadius;

  function showEraserRing(point: Point) {
    const ring = eraserRingRef.current;
    if (!ring) return;
    const diameter = eraserRadius * 2 * zoom;
    ring.style.width = `${diameter}px`;
    ring.style.height = `${diameter}px`;
    ring.style.transform = `translate(${point.x - diameter / 2}px, ${point.y - diameter / 2}px)`;
    ring.style.visibility = "visible";
  }

  function hideEraserRing() {
    eraserRingRef.current?.style.setProperty("visibility", "hidden");
  }

  /**
   * Gumka jak w aplikacji: zwykła wyciera tylko to, po czym przejedzie (kreska
   * rozpada się na kawałki), a gumka do całej kreski zdejmuje każdą kreskę,
   * której dotknie - i kształty, bo obiektu nie da się przeciąć w połowie.
   */
  function applyEraser(pageId: string, x: number, y: number) {
    const radius = eraserRadius;
    const whole = pen.eraserWhole;
    patchPage(pageId, (current) => {
      let touched = false;
      const next: Stroke[] = [];
      for (const stroke of current.strokes ?? []) {
        if (whole) {
          if (strokeHitsCircle(stroke, x, y, radius)) touched = true;
          else next.push(stroke);
          continue;
        }
        const pieces = eraseStrokeFragment(stroke, x, y, radius, () => newId("e"));
        if (pieces.length !== 1 || pieces[0] !== stroke) touched = true;
        next.push(...pieces);
      }
      let shapes = current.shapes;
      if (whole && (shapes?.length ?? 0) > 0) {
        const left = (shapes ?? []).filter((shape) => !shapeHits(shape, x, y, radius));
        if (left.length !== shapes?.length) {
          touched = true;
          shapes = left;
        }
      }
      return touched ? { ...current, strokes: next, shapes } : current;
    });
  }

  // --- Kształty ---

  /*
    Shift trzymany na klawiaturze. Czytamy go z okna, a nie ze zdarzenia
    wskaźnika: przy rysowaniu myszą Shift bywa naciskany i puszczany W TRAKCIE
    ciągnięcia.
  */
  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.key === "Shift") shiftDown.current = true;
    };
    const up = (event: KeyboardEvent) => {
      if (event.key === "Shift") shiftDown.current = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  const squareWanted = () => squareLock || shiftDown.current || secondPointer.current;

  function inkColorNow(): number {
    return color === DEFAULT_INK_COLOR && darkTheme ? DARK_INK_COLOR : color;
  }

  /** Kształt z ustawień paska, jeszcze bez rozmiaru. */
  function shapeTemplate(x: number, y: number): Shape {
    const inkColor = inkColorNow();
    return {
      id: newId("f"),
      kind: shapeKind,
      x,
      y,
      width: 0,
      height: 0,
      color: inkColor,
      strokeWidth: pen.penWidth,
      // Wypełnienie bierze barwę obrysu i przycina jej krycie, żeby pismo pod
      // spodem zostało czytelne - tak samo jak przy zakreślaczu.
      fill: shapeFilled && !isOpenShape(shapeKind) ? withOpacity(inkColor, 0.28) : 0,
      opacity: 1,
    };
  }

  function patchShape(pageId: string, id: string, next: Shape) {
    patchPage(pageId, (current) => ({
      ...current,
      shapes: (current.shapes ?? []).map((entry) => (entry.id === id ? next : entry)),
    }));
  }

  function removeShape(id: string) {
    edit((list) =>
      list.map((entry) =>
        (entry.shapes ?? []).some((shape) => shape.id === id)
          ? { ...entry, shapes: (entry.shapes ?? []).filter((shape) => shape.id !== id) }
          : entry,
      ),
    );
    setSelectedShape(null);
  }

  /** Wzięty kształt razem ze stroną, na której leży. */
  function shapeById(id: string | null): { pageIndex: number; shape: Shape } | null {
    if (!id) return null;
    const list = pagesRef.current;
    for (let i = 0; i < list.length; i += 1) {
      const shape = (list[i].shapes ?? []).find((entry) => entry.id === id);
      if (shape) return { pageIndex: i, shape };
    }
    return null;
  }

  /** Uchwyty wziętego kształtu w układzie strony: rozmiar i obrót. */
  function shapeFrame(shape: Shape, scale: number) {
    const points = shapeHandles(shape);
    const handles: Point[] = [];
    for (let i = 0; i < points.length; i += 2) handles.push({ x: points[i], y: points[i + 1] });
    // Uchwyt obrotu odsuwa się od środka przez środek górnej krawędzi, więc
    // przy kształcie obróconym idzie razem z nim.
    const middle = { x: (handles[0].x + handles[1].x) / 2, y: (handles[0].y + handles[1].y) / 2 };
    const center = shapeCenter(shape);
    const away = Math.hypot(middle.x - center.x, middle.y - center.y);
    const ux = away > 1 ? (middle.x - center.x) / away : 0;
    const uy = away > 1 ? (middle.y - center.y) / away : -1;
    const gap = ROTATE_GAP_PX / scale;
    return { handles, middle, rotate: { x: middle.x + ux * gap, y: middle.y + uy * gap } };
  }

  /** Kształt pod wskaźnikiem. Ostatni na spisie leży na wierzchu. */
  function shapeAt(page: Page, x: number, y: number): Shape | null {
    const shapes = page.shapes ?? [];
    const reach = SHAPE_TAP_PX / zoom;
    for (let i = shapes.length - 1; i >= 0; i -= 1) {
      if (shapeHits(shapes[i], x, y, reach)) return shapes[i];
    }
    return null;
  }

  function shapePointerDown(pointer: number, page: Page, index: number, point: Point) {
    const local = onPageClamped(index, point);
    // Najpierw uchwyty wziętego kształtu - leżą także poza jego obrysem.
    const chosen = shapeById(selectedShape);
    if (chosen && chosen.pageIndex === index) {
      const frameOf = shapeFrame(chosen.shape, zoom);
      const raw = onPage(index, point);
      const reach = HANDLE_REACH_PX / zoom;
      if (Math.hypot(raw.x - frameOf.rotate.x, raw.y - frameOf.rotate.y) <= reach) {
        beginEdit();
        gesture.current = {
          kind: "shape",
          pointer,
          pageId: page.id,
          drag: { what: "rotate", id: chosen.shape.id, base: chosen.shape },
        };
        return;
      }
      const handle = frameOf.handles.findIndex(
        (entry) => Math.hypot(raw.x - entry.x, raw.y - entry.y) <= reach,
      );
      if (handle >= 0) {
        beginEdit();
        gesture.current = {
          kind: "shape",
          pointer,
          pageId: page.id,
          drag: { what: "handle", id: chosen.shape.id, index: handle, base: chosen.shape },
        };
        return;
      }
    }
    const hit = shapeAt(page, local.x, local.y);
    if (hit) {
      setSelectedShape(hit.id);
      beginEdit();
      gesture.current = {
        kind: "shape",
        pointer,
        pageId: page.id,
        drag: { what: "move", id: hit.id, grabX: local.x - hit.x, grabY: local.y - hit.y, base: hit },
      };
      return;
    }
    setSelectedShape(null);
    const template = shapeTemplate(local.x, local.y);
    gesture.current = {
      kind: "shape",
      pointer,
      pageId: page.id,
      drag: { what: "draw", startX: local.x, startY: local.y, template },
    };
    setDraftShape({ pageId: page.id, shape: template });
  }

  function shapePointerMove(current: Extract<Gesture, { kind: "shape" }>, point: Point) {
    const index = pageIndexOf(current.pageId);
    if (index < 0) return;
    const { x, y } = onPageClamped(index, point);
    const drag = current.drag;
    if (drag.what === "draw") {
      setDraftShape({
        pageId: current.pageId,
        shape: fitShapeTo(drag.template, drag.startX, drag.startY, x, y, squareWanted()),
      });
      return;
    }
    if (drag.what === "move") {
      patchShape(current.pageId, drag.id, { ...drag.base, x: x - drag.grabX, y: y - drag.grabY });
      return;
    }
    if (drag.what === "handle") {
      patchShape(current.pageId, drag.id, dragShapeHandle(drag.base, drag.index, x, y, squareWanted()));
      return;
    }
    patchShape(current.pageId, drag.id, rotateShapeTo(drag.base, x, y));
  }

  function shapePointerUp(current: Extract<Gesture, { kind: "shape" }>) {
    secondPointer.current = false;
    if (current.drag.what !== "draw") {
      // Przesunięcie, rozciągnięcie albo obrót - jeden krok historii.
      finishEdit();
      return;
    }
    const drawn = draftShape?.shape;
    setDraftShape(null);
    if (!drawn || !shapeBigEnough(drawn)) return;
    addToPage(current.pageId, (page) => ({ ...page, shapes: [...(page.shapes ?? []), drawn] }));
    setSelectedShape(drawn.id);
  }

  // --- Zdjęcia na stronie ---

  // Notatka założona przed chwilą przez autozapis ma już identyfikator, choć
  // strona przyszła bez niego - stąd saved.noteId, a nie sama właściwość.
  const imageNote = saved.noteId;
  const imageUrl = useCallback(
    (asset: string) => (imageNote ? attachmentUrl(imageNote, asset, token) : ""),
    [imageNote, token],
  );

  /** Kładzie załącznik na bieżącej stronie i przełącza na narzędzie do przesuwania. */
  function insertImage(asset: string) {
    const index = pageNow();
    const page = pagesRef.current[index];
    if (!page) return;
    const width = pageWidth(page);
    const shown = Math.min(320, width - 40);
    // Zdjęcie ląduje tam, gdzie człowiek patrzy, a nie na górze strony.
    const current = viewRef.current;
    const visibleTop = current ? onPage(index, { x: 0, y: 0 }).y : 0;
    const top = Math.max(40, Math.min(pageHeight(page) - shown, visibleTop + 60));
    const image: Image = {
      id: newId("img"),
      asset,
      x: Math.round((width - shown) / 2),
      y: Math.round(top),
      width: shown,
      height: Math.round(shown * 0.72),
      rotation: 0,
    };
    addToPage(page.id, (current) => ({ ...current, images: [...(current.images ?? []), image] }));
    setTool("select");
    setSelectedImage(image.id);
  }

  function patchImage(pageId: string, id: string, patch: Partial<Image>) {
    patchPage(pageId, (current) => ({
      ...current,
      images: (current.images ?? []).map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)),
    }));
  }

  function removeImage(id: string) {
    edit((list) =>
      list.map((entry) =>
        (entry.images ?? []).some((image) => image.id === id)
          ? { ...entry, images: (entry.images ?? []).filter((image) => image.id !== id) }
          : entry,
      ),
    );
    setSelectedImage(null);
  }

  function imageAt(page: Page, x: number, y: number): Image | null {
    const images = page.images ?? [];
    for (let i = images.length - 1; i >= 0; i -= 1) {
      const image = images[i];
      if (x >= image.x && x <= image.x + image.width && y >= image.y && y <= image.y + image.height) {
        return image;
      }
    }
    return null;
  }

  function selectPointerDown(pointer: number, page: Page, index: number, point: Point) {
    const local = onPage(index, point);
    const reach = HANDLE_REACH_PX / zoom;
    const chosen = (page.images ?? []).find((entry) => entry.id === selectedImage);
    if (
      chosen &&
      Math.hypot(local.x - (chosen.x + chosen.width), local.y - (chosen.y + chosen.height)) <= reach
    ) {
      beginEdit();
      gesture.current = {
        kind: "image",
        pointer,
        pageId: page.id,
        imageId: chosen.id,
        what: "resize",
        ox: local.x - (chosen.x + chosen.width),
        oy: local.y - (chosen.y + chosen.height),
      };
      return;
    }
    const hit = imageAt(page, local.x, local.y);
    if (!hit) {
      setSelectedImage(null);
      return;
    }
    setSelectedImage(hit.id);
    beginEdit();
    gesture.current = {
      kind: "image",
      pointer,
      pageId: page.id,
      imageId: hit.id,
      what: "move",
      ox: local.x - hit.x,
      oy: local.y - hit.y,
    };
  }

  function imagePointerMove(current: Extract<Gesture, { kind: "image" }>, point: Point) {
    const index = pageIndexOf(current.pageId);
    if (index < 0) return;
    const { x, y } = onPageClamped(index, point);
    const image = (pagesRef.current[index].images ?? []).find((entry) => entry.id === current.imageId);
    if (!image) return;
    if (current.what === "move") {
      patchImage(current.pageId, image.id, {
        x: Math.round(x - current.ox),
        y: Math.round(y - current.oy),
      });
    } else {
      patchImage(current.pageId, image.id, {
        width: Math.max(24, Math.round(x - current.ox - image.x)),
        height: Math.max(24, Math.round(y - current.oy - image.y)),
      });
    }
  }

  // --- Lasso i schowek ---

  /** Obrys zaznaczenia na jego stronie (null, gdy nic z niego nie zostało). */
  function selectionBox(current: Selection | null): Box | null {
    if (!current) return null;
    const page = pagesRef.current.find((entry) => entry.id === current.pageId);
    return page ? itemsOutline(pickedItems(page, current)) : null;
  }

  function lassoPointerDown(pointer: number, page: Page, index: number, point: Point) {
    const local = onPage(index, point);
    const box = selection?.pageId === page.id ? selectionBox(selection) : null;
    const pad = HANDLE_REACH_PX / zoom;
    if (
      box &&
      local.x >= box.left - pad &&
      local.x <= box.right + pad &&
      local.y >= box.top - pad &&
      local.y <= box.bottom + pad
    ) {
      // Chwyt w zaznaczeniu: przeciąganie, nie nowy obrys.
      const items = pickedItems(page, selection!);
      gesture.current = { kind: "drag", pointer, pageId: page.id, start: local, items, dx: 0, dy: 0 };
      setDragging({ pageId: page.id, items, dx: 0, dy: 0 });
      return;
    }
    setSelection(null);
    gesture.current = { kind: "lasso", pointer, pageId: page.id, points: [local.x, local.y] };
    setLasso({ pageId: page.id, points: [local.x, local.y] });
  }

  function lassoPointerMove(current: Extract<Gesture, { kind: "lasso" | "drag" }>, point: Point) {
    const index = pageIndexOf(current.pageId);
    if (index < 0) return;
    const local = onPage(index, point);
    if (current.kind === "lasso") {
      const n = current.points.length;
      if (Math.hypot(local.x - current.points[n - 2], local.y - current.points[n - 1]) * zoom < 3) return;
      current.points = [...current.points, local.x, local.y];
      setLasso({ pageId: current.pageId, points: current.points });
      return;
    }
    current.dx = local.x - current.start.x;
    current.dy = local.y - current.start.y;
    setDragging({ pageId: current.pageId, items: current.items, dx: current.dx, dy: current.dy });
  }

  function lassoPointerUp(current: Extract<Gesture, { kind: "lasso" | "drag" }>) {
    const index = pageIndexOf(current.pageId);
    if (current.kind === "lasso") {
      setLasso(null);
      const page = pagesRef.current[index];
      if (!page) return;
      const picked = pickInLasso(page, current.points);
      setSelection(pickedCount(picked) > 0 ? { ...picked, pageId: page.id } : null);
      return;
    }
    setDragging(null);
    if (index < 0 || (Math.abs(current.dx) < 0.5 && Math.abs(current.dy) < 0.5)) return;
    // Upuszczenie: strona pod środkiem zaznaczenia, dosunięte do kartki (jak w aplikacji).
    const moved = translateItems(current.items, current.dx, current.dy);
    const box = itemsOutline(moved);
    if (!box) return;
    const list = pagesRef.current;
    const sheets = list.map((entry) => ({ width: pageWidth(entry), height: pageHeight(entry) }));
    const place = landing(box, index, sheets, PAGE_GAP);
    const placed = translateItems(moved, place.dx, place.dy);
    const target = list[place.page];
    const source = current.pageId;
    edit((pages) => {
      const sourceIndex = pages.findIndex((entry) => entry.id === source);
      const targetIndex = pages.findIndex((entry) => entry.id === target.id);
      if (sourceIndex < 0 || targetIndex < 0) return pages;
      const ids = idsOf(current.items);
      const next = pages.map((entry, at) => {
        if (at === sourceIndex && at === targetIndex) return replaceItems(entry, placed);
        if (at === sourceIndex) return withoutPicked(entry, ids);
        if (at === targetIndex) return withItems(entry, placed);
        return entry;
      });
      return grownPages(next, targetIndex, initial.pageMode);
    });
    setSelection({ ...idsOf(placed), pageId: target.id });
  }

  function copySelection(): boolean {
    if (!selection) return false;
    const page = pagesRef.current.find((entry) => entry.id === selection.pageId);
    if (!page) return false;
    const made = makeClip(pickedItems(page, selection), saved.noteId ?? null);
    if (!made) return false;
    clip.current = made;
    pasteSpots.current.reset();
    try {
      const text = JSON.stringify(made);
      if (text.length <= CLIP_STORE_LIMIT) window.localStorage.setItem(CLIP_KEY, text);
      else window.localStorage.removeItem(CLIP_KEY);
    } catch {
      // Pełny localStorage - schowek zostaje w pamięci tej karty.
    }
    setClipReady(true);
    return true;
  }

  function deleteSelection() {
    if (!selection) return;
    const current = selection;
    edit((list) => list.map((entry) => (entry.id === current.pageId ? withoutPicked(entry, current) : entry)));
    setSelection(null);
  }

  function cutSelection() {
    if (copySelection()) deleteSelection();
  }

  /** Wkleja schowek na środek widocznej części bieżącej strony. */
  function paste(): boolean {
    const stored = clip.current ?? parseClip(window.localStorage.getItem(CLIP_KEY));
    if (!stored) return false;
    const items = clipFor(stored, saved.noteId ?? null);
    const index = pageNow();
    const page = pagesRef.current[index];
    if (!page) return false;
    const size = frameSizeRef.current;
    const middle = onPageClamped(index, { x: size.width / 2, y: size.height / 2 });
    const step = pasteSpots.current.next(page.id, middle.x, middle.y);
    const fresh = freshIds(items, () => newId("w"));
    const box = itemsOutline(fresh);
    if (!box) return false;
    const sheet = { width: pageWidth(page), height: pageHeight(page) };
    const offset = pasteOffset(box, middle.x + step, middle.y + step, sheet);
    const placed = translateItems(fresh, offset.dx, offset.dy);
    addToPage(page.id, (current) => withItems(current, placed));
    chooseTool("lasso");
    setSelection({ ...idsOf(placed), pageId: page.id });
    return true;
  }

  function selectAll() {
    const page = pagesRef.current[pageNow()];
    if (!page) return;
    const picked = pickAll(page);
    chooseTool("lasso");
    setSelection(pickedCount(picked) > 0 ? { ...picked, pageId: page.id } : null);
  }

  /** Strzałki przesuwają zaznaczenie o punkt (z Shiftem o 10). */
  function nudgeSelection(dx: number, dy: number) {
    if (!selection) return;
    const current = selection;
    edit((list) =>
      list.map((entry) =>
        entry.id === current.pageId
          ? replaceItems(entry, translateItems(pickedItems(entry, current), dx, dy))
          : entry,
      ),
    );
  }

  // --- Pola tekstowe ---

  function textBoxOf(target: { pageId: string; id: string } | null): TextBox | null {
    if (!target) return null;
    const page = pagesRef.current.find((entry) => entry.id === target.pageId);
    return (page?.texts ?? []).find((box) => box.id === target.id) ?? null;
  }

  function patchText(target: { pageId: string; id: string }, patch: Partial<TextBox>) {
    patchPage(target.pageId, (current) => ({
      ...current,
      texts: (current.texts ?? []).map((box) => (box.id === target.id ? { ...box, ...patch } : box)),
    }));
  }

  function focusText() {
    requestAnimationFrame(() => {
      const area = textAreaRef.current;
      if (!area) return;
      area.focus({ preventScroll: true });
      const end = area.value.length;
      area.setSelectionRange(end, end);
    });
  }

  /** Początek edycji pola: od tej chwili zmiany pola zbierają się w jeden krok historii. */
  function startTextEdit(target: { pageId: string; id: string }) {
    if (!gestureStart.current) beginEdit();
    setActiveText(target);
    const box = textBoxOf(target);
    if (box) {
      setTextStyle({
        font: box.font ?? "body",
        fontSize: box.fontSize ?? 14,
        bold: Boolean(box.bold),
        italic: Boolean(box.italic),
        underline: Boolean(box.underline),
        align: box.align ?? "left",
        background: Boolean(box.background),
      });
    }
    focusText();
  }

  /** Koniec edycji pola. Puste pole znika - zostawałoby na kartce niewidoczne. */
  function endTextEdit() {
    const target = activeText;
    if (!target) return;
    const box = textBoxOf(target);
    if (box && !(box.text ?? "").trim()) {
      patchPage(target.pageId, (current) => ({
        ...current,
        texts: (current.texts ?? []).filter((entry) => entry.id !== target.id),
      }));
    }
    setActiveText(null);
    finishEdit();
  }

  function removeActiveText() {
    const target = activeText;
    if (!target) return;
    patchPage(target.pageId, (current) => ({
      ...current,
      texts: (current.texts ?? []).filter((entry) => entry.id !== target.id),
    }));
    setActiveText(null);
    finishEdit();
  }

  function textAt(page: Page, x: number, y: number): TextBox | null {
    const boxes = page.texts ?? [];
    for (let i = boxes.length - 1; i >= 0; i -= 1) {
      const box = boxes[i];
      if (x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height) return box;
    }
    return null;
  }

  function textPointerDown(pointer: number, page: Page, index: number, point: Point) {
    const local = onPage(index, point);
    const reach = HANDLE_REACH_PX / zoom;
    const active = activeText?.pageId === page.id ? textBoxOf(activeText) : null;
    if (active && Math.hypot(local.x - (active.x + active.width), local.y - (active.y + active.height)) <= reach) {
      gesture.current = { kind: "text", pointer, pageId: page.id, id: active.id, what: "resize", start: local, base: active, moved: false };
      return;
    }
    const hit = textAt(page, local.x, local.y);
    if (hit) {
      if (!active || active.id !== hit.id) {
        if (activeText) endTextEdit();
        startTextEdit({ pageId: page.id, id: hit.id });
      }
      gesture.current = { kind: "text", pointer, pageId: page.id, id: hit.id, what: "move", start: local, base: hit, moved: false };
      return;
    }
    if (activeText) {
      // Klik obok edytowanego pola tylko je zamyka - nowe pole dopiero następnym.
      endTextEdit();
      return;
    }
    // Nowe pole w miejscu kliknięcia, w całości na kartce (jak addTextBox w aplikacji).
    const width = Math.min(TEXT_BOX_WIDTH, pageWidth(page));
    const height = Math.max(TEXT_BOX_HEIGHT, Math.ceil(textStyle.fontSize * 1.3 + 8));
    const box: TextBox = {
      id: newId("t"),
      x: Math.round(Math.min(Math.max(0, local.x), pageWidth(page) - width)),
      y: Math.round(Math.min(Math.max(0, local.y - height / 2), pageHeight(page) - height)),
      width,
      height,
      text: "",
      fontSize: textStyle.fontSize,
      color: inkColorNow(),
      bold: textStyle.bold,
      italic: textStyle.italic,
      underline: textStyle.underline,
      font: textStyle.font,
      align: textStyle.align,
      background: textStyle.background ? withOpacity(inkColorNow(), 0.14) : 0,
    };
    beginEdit();
    patchPage(page.id, (current) => ({ ...current, texts: [...(current.texts ?? []), box] }));
    setActiveText({ pageId: page.id, id: box.id });
    focusText();
  }

  function textPointerMove(current: Extract<Gesture, { kind: "text" }>, point: Point) {
    const index = pageIndexOf(current.pageId);
    if (index < 0) return;
    const local = onPage(index, point);
    const dx = local.x - current.start.x;
    const dy = local.y - current.start.y;
    if (!current.moved && Math.hypot(dx, dy) * zoom < 4) return;
    current.moved = true;
    const page = pagesRef.current[index];
    const target = { pageId: current.pageId, id: current.id };
    if (current.what === "move") {
      patchText(target, {
        x: Math.round(Math.min(Math.max(0, current.base.x + dx), pageWidth(page) - current.base.width)),
        y: Math.round(Math.min(Math.max(0, current.base.y + dy), pageHeight(page) - current.base.height)),
      });
    } else {
      patchText(target, {
        width: Math.round(Math.max(40, Math.min(pageWidth(page) - current.base.x, current.base.width + dx))),
        height: Math.round(Math.max(24, Math.min(pageHeight(page) - current.base.y, current.base.height + dy))),
      });
    }
  }

  function textPointerUp(_current: Extract<Gesture, { kind: "text" }>) {
    // Po kliknięciu albo przesunięciu pola pisze się dalej w nim.
    focusText();
  }

  /** Krój, wielkość, wyróżnienia - dla pola w edycji i dla następnych pól. */
  function styleText(patch: Partial<TextStyle>) {
    const next = { ...textStyle, ...patch };
    setTextStyle(next);
    if (activeText) {
      const box = textBoxOf(activeText);
      const change: Partial<TextBox> = {};
      if (patch.font !== undefined) change.font = patch.font;
      if (patch.fontSize !== undefined) change.fontSize = patch.fontSize;
      if (patch.bold !== undefined) change.bold = patch.bold;
      if (patch.italic !== undefined) change.italic = patch.italic;
      if (patch.underline !== undefined) change.underline = patch.underline;
      if (patch.align !== undefined) change.align = patch.align;
      if (patch.background !== undefined) {
        change.background = patch.background ? withOpacity(box?.color ?? inkColorNow(), 0.14) : 0;
      }
      patchText(activeText, change);
      focusText();
    }
  }

  function onTextInput(event: React.ChangeEvent<HTMLTextAreaElement>) {
    if (activeText) patchText(activeText, { text: event.currentTarget.value });
  }

  /*
    Pole rośnie razem z tekstem - po pisaniu, ale też po zmianie wielkości
    albo kroju - i nigdy samo nie maleje (zmniejsza się je rogiem, jak
    w aplikacji). Pole do pisania siedzi na kartce bez skali, więc jego
    scrollHeight jest od razu w jednostkach strony.
  */
  useLayoutEffect(() => {
    const area = textAreaRef.current;
    if (!area || !activeText) return;
    const page = pagesRef.current.find((entry) => entry.id === activeText.pageId);
    const box = (page?.texts ?? []).find((entry) => entry.id === activeText.id);
    if (!box || area.scrollHeight <= box.height + 0.5) return;
    const height = Math.min(Math.ceil(area.scrollHeight), pageHeight(page) - box.y);
    if (height > box.height) patchText(activeText, { height });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pages, activeText]);

  // --- Pisanie ---

  function pointerKind(event: React.PointerEvent): string {
    if (event.pointerType === "pen") return "stylus";
    if (event.pointerType === "touch") return "finger";
    return "mouse";
  }

  function penSettings(input: string) {
    const inkColor = inkColorNow();
    /*
      Zakreślacz bierze barwę wybraną na pasku, tylko przycina jej krycie, żeby
      pismo pod spodem zostało czytelne. Kiedy nikt nic nie wybrał, zostaje
      domyślna żółć.
    */
    const highlighterColor =
      inkColor === DEFAULT_INK_COLOR || inkColor === DARK_INK_COLOR
        ? argbColor(255, 230, 80, 120)
        : withOpacity(inkColor, Math.min(opacityOf(inkColor) || 1, 0.47));
    // Narzędzie w pliku to rodzaj pióra (InkTool) - te same nazwy co w aplikacji.
    return tool === "highlighter"
      ? { tool: "highlighter", color: highlighterColor, size: pen.highlighterWidth, input }
      : { tool: pen.penKind, color: inkColor, size: pen.penWidth, input };
  }

  function startStroke(
    settings: Extract<Gesture, { kind: "draw" }>["settings"],
    x: number,
    y: number,
    pressure: number,
  ): Stroke {
    return beginStroke({
      tool: settings.tool,
      color: settings.color,
      size: settings.size,
      x,
      y,
      input: settings.input,
      pressure,
    });
  }

  /*
    Kreska w trakcie pisania nie idzie przez stan Reacta. Rysik tabletu
    graficznego daje 200 i więcej punktów na sekundę - gdyby każdy kopiował
    całą kreskę i przerysowywał edytor, długie zdanie zaczynałoby się
    zacinać. Punkty dopisują się w miejscu, a ścieżka na ekranie odświeża
    się raz na klatkę (requestAnimationFrame) prosto w elemencie <path>.
    React dostaje kreskę dwa razy: na początku i gotową.
  */
  const draftPathRef = useRef<SVGPathElement | null>(null);
  const draftLive = useRef<Stroke | null>(null);
  const paintPending = useRef(false);

  function paintDraft() {
    if (paintPending.current) return;
    paintPending.current = true;
    requestAnimationFrame(() => {
      paintPending.current = false;
      const stroke = draftLive.current;
      const element = draftPathRef.current;
      if (stroke && element) element.setAttribute("d", draftPathOf(stroke));
    });
  }

  function beginDraft(pageId: string, stroke: Stroke) {
    draftLive.current = stroke;
    setDraft({ pageId, stroke });
  }

  function dropDraft() {
    draftLive.current = null;
    setDraft(null);
  }

  /** Gotowa kreska z własną kopią punktów - kreska w trakcie pisania dopisywała je w miejscu. */
  function finishedStroke(stroke: Stroke): Stroke {
    return { ...stroke, points: (stroke.points ?? []).slice() };
  }

  function pushPoint(stroke: Stroke, x: number, y: number, elapsed: number, pressure: number) {
    (stroke.points ??= []).push(...packStrokePoint(x, y, elapsed, pressure));
  }

  /** Jeden punkt pisaka: na kartce dopisuje, za brzegiem kończy kreskę, po powrocie zaczyna nową. */
  function drawTo(current: Extract<Gesture, { kind: "draw" }>, point: Point, pressure: number) {
    const index = pageIndexOf(current.pageId);
    if (index < 0) return;
    const page = pagesRef.current[index];
    const width = pageWidth(page);
    const height = pageHeight(page);
    const raw = onPage(index, point);
    const onSheet = insidePage(raw.x, raw.y, width, height);
    const elapsed = performance.now() - current.startedAt;

    if (!current.stroke) {
      // Pisak dopiero wjeżdża na kartkę: nowa kreska od brzegu.
      if (!onSheet) {
        current.outside = raw;
        return;
      }
      const entry = current.outside ? edgePoint(raw, current.outside, width, height) : raw;
      const fresh = startStroke(current.settings, entry.x, entry.y, pressure);
      if (entry.x !== raw.x || entry.y !== raw.y) pushPoint(fresh, raw.x, raw.y, 8, pressure);
      current.stroke = fresh;
      current.startedAt = performance.now() - (current.outside ? 8 : 0);
      current.outside = null;
      current.last = raw;
      beginDraft(current.pageId, fresh);
      return;
    }

    if (!onSheet) {
      // Kreska kończy się na brzegu - atrament poza kartką byłby w pliku,
      // ale aplikacja by go nie pokazała.
      const exit = edgePoint(current.last, raw, width, height);
      pushPoint(current.stroke, exit.x, exit.y, elapsed, pressure);
      const finished = finishedStroke(current.stroke);
      current.stroke = null;
      current.outside = raw;
      dropDraft();
      commitStroke(current.pageId, finished);
      return;
    }

    if (Math.hypot(raw.x - current.last.x, raw.y - current.last.y) * zoom < MIN_SAMPLE_PX) return;
    current.last = raw;
    pushPoint(current.stroke, raw.x, raw.y, elapsed, pressure);
    paintDraft();
  }

  // --- Gesty na pulpicie ---

  function startPinch() {
    const points = [...touches.current.values()];
    if (points.length < 2 || !viewRef.current) return;
    const [a, b] = points;
    // Kreska zaczęta pierwszym palcem była początkiem szczypania, nie pismem.
    const was = gesture.current;
    if (was?.kind === "draw") dropDraft();
    if (was?.kind === "shape" && was.drag.what === "draw") setDraftShape(null);
    if (was?.kind === "lasso") setLasso(null);
    if (was?.kind === "drag") setDragging(null);
    if (was?.kind === "erase" || was?.kind === "image" || (was?.kind === "shape" && was.drag.what !== "draw")) {
      finishEdit();
    }
    gesture.current = {
      kind: "pinch",
      distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
      center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
      view: viewRef.current,
    };
    hideEraserRing();
  }

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    // Kliknięcie w samo pole do pisania należy do niego (kursor, zaznaczanie tekstu).
    if ((event.target as HTMLElement).closest?.(".hw-text-edit")) return;
    const point = framePoint(event);
    // Skupienie na edytorze: od tej chwili skróty klawiszowe należą do
    // pulpitu, a pole tytułu przestaje łapać klawisze.
    if (document.activeElement !== rootRef.current && tool !== "text") {
      rootRef.current?.focus({ preventScroll: true });
    }

    if (event.pointerType === "touch") {
      touches.current.set(event.pointerId, point);
      if (touches.current.size >= 2) {
        // Drugi palec przy rysowaniu kształtu prosi o proporcje 1:1, jak w aplikacji.
        const was = gesture.current;
        if (was?.kind === "shape" && was.drag.what !== "move") {
          secondPointer.current = true;
          return;
        }
        startPinch();
        return;
      }
    }
    if (event.pointerType === "pen" && !fingerChosen.current && !fingerPans) {
      // Kto ma rysik, ten pisze rysikiem, a palcem przesuwa - jak w aplikacji.
      setFingerPans(true);
    }

    const panWanted =
      event.button === 1 ||
      spaceRef.current ||
      tool === "hand" ||
      (event.pointerType === "touch" && fingerPans);
    if (event.pointerType === "mouse" && event.button !== 0 && event.button !== 1) return;

    event.preventDefault();
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {
      // Wskaźnik, którego przeglądarka już nie zna - gest i tak dojdzie do końca.
    }

    if (panWanted) {
      gesture.current = { kind: "pan", pointer: event.pointerId, lastX: point.x, lastY: point.y };
      setPanning(true);
      return;
    }

    const index = pageUnder(point);
    const page = pagesRef.current[index];
    if (!page) return;

    /*
      Tablet graficzny: odwrócony rysik (gumka na końcu, przycisk 5) albo
      przycisk na boku rysika wycierają, cokolwiek jest wybrane na pasku -
      jak w programach do pisania odręcznego. Po oderwaniu wraca narzędzie.
    */
    const penEraser =
      event.pointerType === "pen" &&
      (event.button === 5 || event.button === 2 || (event.buttons & (32 | 2)) !== 0);
    if (penEraser) {
      if (activeText) endTextEdit();
      const local = onPage(index, point);
      beginEdit();
      gesture.current = { kind: "erase", pointer: event.pointerId, pageId: page.id };
      showEraserRing(point);
      applyEraser(page.id, local.x, local.y);
      return;
    }

    if (tool === "shapes") {
      shapePointerDown(event.pointerId, page, index, point);
      return;
    }
    if (tool === "select") {
      selectPointerDown(event.pointerId, page, index, point);
      return;
    }
    if (tool === "lasso") {
      lassoPointerDown(event.pointerId, page, index, point);
      return;
    }
    if (tool === "text") {
      textPointerDown(event.pointerId, page, index, point);
      return;
    }
    if (tool === "eraser") {
      const local = onPage(index, point);
      beginEdit();
      gesture.current = { kind: "erase", pointer: event.pointerId, pageId: page.id };
      showEraserRing(point);
      applyEraser(page.id, local.x, local.y);
      return;
    }

    const pressure = event.pressure && event.pressure > 0 ? event.pressure : 0.5;
    const settings = penSettings(pointerKind(event));
    const raw = onPage(index, point);
    const onSheet = insidePage(raw.x, raw.y, pageWidth(page), pageHeight(page));
    const stroke = onSheet ? startStroke(settings, raw.x, raw.y, pressure) : null;
    gesture.current = {
      kind: "draw",
      pointer: event.pointerId,
      pageId: page.id,
      stroke,
      settings,
      startedAt: performance.now(),
      outside: onSheet ? null : raw,
      last: raw,
    };
    if (stroke) beginDraft(page.id, stroke);
  }

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const point = framePoint(event);
    if (event.pointerType === "touch" && touches.current.has(event.pointerId)) {
      touches.current.set(event.pointerId, point);
    }
    const current = gesture.current;

    if (current?.kind === "pinch") {
      const points = [...touches.current.values()];
      if (points.length < 2) return;
      const [a, b] = points;
      const distance = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
      const center = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const start = current.view;
      const scaled = zoomAround(start, distance / current.distance, current.center.x, current.center.y);
      manualZoom.current = true;
      moveView({
        ...scaled,
        x: scaled.x + center.x - current.center.x,
        y: scaled.y + center.y - current.center.y,
      });
      return;
    }

    if (tool === "eraser" && event.pointerType !== "touch") showEraserRing(point);
    if (!current || ("pointer" in current && current.pointer !== event.pointerId)) return;

    if (current.kind === "pan") {
      const view = viewRef.current;
      if (!view) return;
      moveView({ ...view, x: view.x + point.x - current.lastX, y: view.y + point.y - current.lastY });
      current.lastX = point.x;
      current.lastY = point.y;
      return;
    }
    if (current.kind === "erase") {
      const index = pageIndexOf(current.pageId);
      if (index < 0) return;
      showEraserRing(point);
      const local = onPage(index, point);
      applyEraser(current.pageId, local.x, local.y);
      return;
    }
    if (current.kind === "shape") {
      shapePointerMove(current, point);
      return;
    }
    if (current.kind === "image") {
      imagePointerMove(current, point);
      return;
    }
    if (current.kind === "lasso" || current.kind === "drag") {
      lassoPointerMove(current, point);
      return;
    }
    if (current.kind === "text") {
      textPointerMove(current, point);
      return;
    }
    if (current.kind === "draw") {
      // Rysik i mysz zgłaszają więcej punktów niż klatek - bierzemy wszystkie,
      // żeby szybko pisana litera nie robiła się kanciasta.
      const native = event.nativeEvent;
      const samples =
        typeof native.getCoalescedEvents === "function" ? native.getCoalescedEvents() : [];
      const list = samples.length > 0 ? samples : [native];
      // Punkty jednego zdarzenia liczą się od tego samego położenia ramki.
      const box = frameBox.current;
      for (const sample of list) {
        const pressure = sample.pressure && sample.pressure > 0 ? sample.pressure : 0.5;
        drawTo(current, { x: sample.clientX - box.left, y: sample.clientY - box.top }, pressure);
      }
    }
  }

  function onPointerUp(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "touch") {
      touches.current.delete(event.pointerId);
      // Palec nie wisi nad kartką, więc po oderwaniu kółko znika.
      hideEraserRing();
    }
    const current = gesture.current;
    if (!current) return;

    if (current.kind === "pinch" || current.kind === "rest") {
      gesture.current = touches.current.size > 0 ? { kind: "rest" } : null;
      return;
    }
    if ("pointer" in current && current.pointer !== event.pointerId) {
      if (current.kind === "shape" && event.pointerType === "touch") secondPointer.current = false;
      return;
    }
    gesture.current = null;

    if (current.kind === "pan") {
      setPanning(false);
      return;
    }
    if (current.kind === "erase" || current.kind === "image") {
      if (current.kind === "erase" && tool !== "eraser") hideEraserRing();
      finishEdit();
      return;
    }
    if (current.kind === "lasso" || current.kind === "drag") {
      lassoPointerUp(current);
      return;
    }
    if (current.kind === "text") {
      textPointerUp(current);
      return;
    }
    if (current.kind === "shape") {
      shapePointerUp(current);
      return;
    }
    if (current.kind === "draw") {
      dropDraft();
      if (event.type === "pointercancel" && (current.stroke?.points?.length ?? 0) <= 12) return;
      if (current.stroke) commitStroke(current.pageId, finishedStroke(current.stroke));
    }
  }

  // --- Klawiatura ---

  /** Narzędzia pod literami - te same w spisie skrótów. Litery pióra wybierają też jego rodzaj. */
  const TOOL_KEYS: Record<string, Tool> = {
    t: "text",
    l: "lasso",
    m: "highlighter",
    e: "eraser",
    s: "shapes",
    v: "select",
    h: "hand",
  };
  const PEN_KEYS: Record<string, PenKind> = { p: "pen", f: "fineliner", o: "pencil", d: "dashed" };

  function chooseTool(next: Tool) {
    if (next !== "text" && activeText) endTextEdit();
    setTool(next);
    // Kształt zostaje wzięty tylko przy narzędziu, które umie go ruszyć.
    if (next !== "shapes") setSelectedShape(null);
    if (next !== "select") setSelectedImage(null);
    if (next !== "lasso") setSelection(null);
  }

  function choosePen(kind: PenKind) {
    updatePen({ penKind: kind });
    chooseTool("pen");
  }

  /** [ i ] - grubość bieżącego narzędzia albo promień gumki. */
  function stepSize(direction: 1 | -1) {
    if (tool === "eraser") updatePen({ eraserRadius: stepIn(ERASER_RADII, pen.eraserRadius, direction) });
    else if (tool === "highlighter") {
      updatePen({ highlighterWidth: stepIn(HIGHLIGHTER_WIDTHS, pen.highlighterWidth, direction) });
    } else updatePen({ penWidth: stepIn(PEN_WIDTHS, pen.penWidth, direction) });
  }

  /*
    Skróty działają, kiedy edytor ma skupienie (kliknięcie w pulpit je daje)
    albo stoi na całym ekranie - i nigdy w polu do pisania. Funkcja siedzi
    w refie, żeby słuchacz na oknie zawsze widział bieżący stan edytora.
  */
  const onKey = useRef<(event: KeyboardEvent) => void>(() => {});
  onKey.current = (event: KeyboardEvent) => {
    const root = rootRef.current;
    if (!root) return;
    const dialogOpen = Boolean(document.querySelector(".confirm-veil"));
    if (dialogOpen) return;
    const active = fullscreenRef.current || root.contains(document.activeElement);

    if (event.key === "Escape") {
      if (showShortcuts) {
        setShowShortcuts(false);
        return;
      }
      if (!active) return;
      if (selectedShape || selectedImage || selection) {
        setSelectedShape(null);
        setSelectedImage(null);
        setSelection(null);
        return;
      }
      if (fullscreenRef.current) leaveFullscreen();
      return;
    }
    if (typingTarget(event.target) || !active) return;

    if (event.code === "Space" && !event.ctrlKey && !event.metaKey) {
      // Spacja trzymana nad pulpitem łapie kartkę „ręką", jak w programach graficznych.
      event.preventDefault();
      if (!spaceRef.current) {
        spaceRef.current = true;
        setSpaceHeld(true);
      }
      return;
    }

    const key = event.key.toLowerCase();
    if (event.ctrlKey || event.metaKey) {
      if (event.altKey) return;
      if (key === "c" || key === "x") {
        if (!selection) return;
        event.preventDefault();
        if (key === "c") copySelection();
        else cutSelection();
      } else if (key === "v") {
        // Bez schowka kartki Ctrl+V zostaje przeglądarce.
        if (paste()) event.preventDefault();
      } else if (key === "a") {
        event.preventDefault();
        selectAll();
      } else if (key === "z" && !event.shiftKey) {
        event.preventDefault();
        undo();
      } else if ((key === "z" && event.shiftKey) || key === "y") {
        event.preventDefault();
        redo();
      } else if (key === "=" || key === "+") {
        event.preventDefault();
        zoomBy(ZOOM_STEP);
      } else if (key === "-" || key === "_") {
        event.preventDefault();
        zoomBy(1 / ZOOM_STEP);
      } else if (key === "0") {
        event.preventDefault();
        fitWidth();
      }
      return;
    }
    if (event.altKey) return;

    if (key === "delete" || key === "backspace") {
      if (selection) {
        event.preventDefault();
        deleteSelection();
      } else if (selectedShape) {
        event.preventDefault();
        removeShape(selectedShape);
      } else if (selectedImage) {
        event.preventDefault();
        removeImage(selectedImage);
      }
      return;
    }
    if (selection && key.startsWith("arrow")) {
      event.preventDefault();
      const step = event.shiftKey ? 10 : 1;
      nudgeSelection(
        key === "arrowleft" ? -step : key === "arrowright" ? step : 0,
        key === "arrowup" ? -step : key === "arrowdown" ? step : 0,
      );
      return;
    }
    if (key === "pagedown" || key === "pageup") {
      event.preventDefault();
      const here = pageNow();
      showPage(Math.min(pagesRef.current.length - 1, Math.max(0, here + (key === "pagedown" ? 1 : -1))));
      return;
    }
    if (key === "[" || key === "]") {
      event.preventDefault();
      stepSize(key === "]" ? 1 : -1);
      return;
    }
    if (event.key === "?") {
      event.preventDefault();
      setShowShortcuts((open) => !open);
      return;
    }
    if (event.shiftKey) return;
    const kind = PEN_KEYS[key];
    if (kind) {
      event.preventDefault();
      choosePen(kind);
      return;
    }
    const chosen = TOOL_KEYS[key];
    if (chosen) {
      event.preventDefault();
      // Drugie E przełącza gumkę: kawałek albo cała kreska.
      if (chosen === "eraser" && tool === "eraser") updatePen({ eraserWhole: !pen.eraserWhole });
      chooseTool(chosen);
    }
  };

  useEffect(() => {
    const down = (event: KeyboardEvent) => onKey.current(event);
    const up = (event: KeyboardEvent) => {
      if (event.code === "Space" && spaceRef.current) {
        spaceRef.current = false;
        setSpaceHeld(false);
      }
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  // --- Kolory ---

  /** Zmienia sloty i od razu je zapisuje - paleta ma przeżyć zamknięcie karty. */
  function updatePalette(next: number[]) {
    setCustomColors(next);
    savePalette(next);
  }

  function paintSlot(index: number, value: number) {
    updatePalette(customColors.map((entry, at) => (at === index ? value : entry)));
  }

  /** Dokłada pusty slot i od razu w niego wchodzi. */
  function addColorSlot() {
    if (customColors.length >= MAX_CUSTOM_COLORS) return;
    updatePalette([...customColors, BLANK_SLOT]);
    setActiveSlot(customColors.length);
    setColor(BLANK_SLOT);
    if (tool === "eraser") setTool("pen");
  }

  /**
   * Barwa z palety zmienia tylko ten slot, w którym stoimy. Okno koloru woła
   * onChange przy każdym drgnięciu suwaka - pierwsze drgnięcie zakłada slot,
   * kolejne malują już tylko jego.
   */
  function pickCustomColor(hex: string) {
    const chosen = withOpacity(argbFromHex(hex), opacityOf(color) || 1);
    setColor(chosen);
    if (tool === "eraser") setTool("pen");

    if (activeSlot != null && activeSlot < customColors.length) {
      paintSlot(activeSlot, chosen);
      return;
    }
    if (customColors.length >= MAX_CUSTOM_COLORS) {
      const last = customColors.length - 1;
      setActiveSlot(last);
      paintSlot(last, chosen);
      return;
    }
    updatePalette([...customColors, chosen]);
    setActiveSlot(customColors.length);
  }

  /** Krycie zmienia barwę pisma, a gdy stoimy w slocie - również jego. */
  function pickOpacity(percent: number) {
    const next = withOpacity(color, percent / 100);
    setColor(next);
    if (activeSlot != null && activeSlot < customColors.length) paintSlot(activeSlot, next);
  }

  // --- Widok ---

  const pageCount = pages.length;
  const shownPage = view ? currentPage(view, layout, frame.height) : 0;
  const chosenShape = tool === "shapes" ? shapeById(selectedShape) : null;

  const cursor = panning
    ? "grabbing"
    : spaceHeld || tool === "hand"
      ? "grab"
      : tool === "eraser"
        ? "none"
        : tool === "select"
          ? "default"
          : tool === "text"
            ? "text"
          : dragging
            ? "grabbing"
            : "crosshair";

  const titleField = (
    <input
      id="title"
      name="title"
      type="text"
      value={noteTitle}
      onChange={(event) => setNoteTitle(event.target.value)}
      maxLength={TITLE_LIMIT}
      placeholder={words.untitled}
    />
  );

  const saveButton = (
    <button type="submit" className={fullscreen ? "compact primary" : "primary"} disabled={busy}>
      <Icon name="save" size={18} />
      {busy ? words.savingWord : saved.noteId ? words.save : submitLabel}
    </button>
  );

  const saveStatus = (
    <SaveStatus
      busy={busy}
      dirty={dirty}
      saved={saved.saved}
      autosaves={autosaves}
      autoSaveOff={!autoSave}
      error={shownError}
    />
  );

  // --- Kawałki paska używane w dwóch miejscach: w rzędzie na szerokim
  // ekranie i w menu na telefonie ---

  const currentWidth = tool === "highlighter" ? pen.highlighterWidth : pen.penWidth;
  const widthButtons = (tool === "highlighter" ? HIGHLIGHTER_WIDTHS : PEN_WIDTHS).map((value) => (
    <WidthButton
      key={value}
      value={value}
      label={`${words.widthWord} ${value}`}
      on={currentWidth === value}
      onPick={() => updatePen(tool === "highlighter" ? { highlighterWidth: value } : { penWidth: value })}
    />
  ));

  const colourSwatches = (
    <>
      {penColours(words).map((entry) => {
        const active = activeSlot == null && color === entry.color;
        return (
          <button
            key={entry.id}
            type="button"
            className={`ink-swatch${active ? " active" : ""}`}
            title={entry.label}
            aria-label={entry.label}
            aria-pressed={active}
            onClick={() => {
              setColor(entry.color);
              setActiveSlot(null);
              if (activeText && entry.id !== "highlighter") {
                // Barwa z paska maluje edytowane pole.
                patchText(activeText, {
                  color: entry.color === DEFAULT_INK_COLOR && darkTheme ? DARK_INK_COLOR : entry.color,
                });
                focusText();
                return;
              }
              if (entry.id === "highlighter") chooseTool("highlighter");
            }}
            style={{ background: displayInkColor(entry.color) }}
          />
        );
      })}

      {/*
        Własne kolory. Klucz idzie z miejsca w rzędzie, nie z barwy:
        dwa sloty wolno pomalować tak samo.
      */}
      {customColors.map((entry, index) => (
        <button
          key={index}
          type="button"
          className={`ink-swatch${activeSlot === index ? " active" : ""}`}
          title={ownColourSlotHint(words, index + 1)}
          aria-label={ownColourSlot(words, index + 1)}
          aria-pressed={activeSlot === index}
          onClick={() => {
            setColor(entry);
            setActiveSlot(index);
          }}
          style={{ background: displayInkColor(entry) }}
        />
      ))}
    </>
  );

  const ownColourControls = (
    <>
      <MenuHeading>{words.ownInkColour}</MenuHeading>
      <div className="toolbar-menu-row">
        <label
          className="small hw-inline-field"
          title={activeSlot == null ? words.pickOwnColourNewSlot : changeOwnColour(words, activeSlot + 1)}
        >
          <input
            type="color"
            aria-label={words.ownInkColour}
            value={hexFromArgb(color, "#23211d")}
            onChange={(event) => pickCustomColor(event.target.value)}
            className="hw-color-input"
          />
          {activeSlot == null ? words.pickOwnColourNewSlot : changeOwnColour(words, activeSlot + 1)}
        </label>
      </div>
      <button
        type="button"
        className="compact menu-item"
        title={
          customColors.length >= MAX_CUSTOM_COLORS
            ? tooManyOwnColours(words, MAX_CUSTOM_COLORS)
            : words.addOwnColour
        }
        disabled={customColors.length >= MAX_CUSTOM_COLORS}
        onClick={addColorSlot}
      >
        <Icon name="add" size={18} />
        {words.addOwnColour}
      </button>
      <span className="toolbar-menu-sep" />
      <label className="small hw-inline-field hw-opacity" title={words.strokeOpacity}>
        <Icon name="opacity" size={18} />
        {words.strokeOpacity}
        <input
          type="range"
          min={10}
          max={100}
          step={5}
          aria-label={words.strokeOpacity}
          value={Math.round((opacityOf(color) || 1) * 100)}
          onChange={(event) => pickOpacity(Number(event.target.value))}
        />
        <span className="hw-opacity-value">{Math.round((opacityOf(color) || 1) * 100)}%</span>
      </label>
    </>
  );

  return (
    <form
      ref={rootRef}
      tabIndex={-1}
      onSubmit={(event) => {
        event.preventDefault();
        saveNow();
      }}
      className={`sheet hw-editor${fullscreen ? " hw-fullscreen" : ""}`}
    >
      {saved.noteId ? <input type="hidden" name="noteId" value={saved.noteId} /> : null}
      {saved.version != null ? (
        <input type="hidden" name="baseVersion" value={String(baseVersion)} />
      ) : null}
      <input type="hidden" name="liveClient" value={live.clientId} />
      <BackField />
      <input type="hidden" name="handwritingJson" value={payload} />

      {fullscreen ? (
        <div className="hw-topbar">
          <div className="hw-topbar-title">{titleField}</div>
          <LivePresence live={live} />
          {saveStatus}
          {saveButton}
          <button
            type="button"
            className="compact"
            onClick={leaveFullscreen}
            title={words.fullscreenOff}
          >
            <Icon name="fullscreen_exit" size={18} />
            {words.fullscreenOff}
          </button>
        </div>
      ) : (
        <>
          <div className="field">
            <div className="field-head">
              <label htmlFor="title">{words.noteTitle}</label>
              <LivePresence live={live} />
            </div>
            {titleField}
          </div>
          {!saved.noteId && newNoteFolder ? <NewNoteFolderField {...newNoteFolder} /> : null}
        </>
      )}

      {/*
        Pasek w dwóch rzędach, bez przewijania w bok - gdy brakuje miejsca,
        rząd się zawija. Górny jest zawsze ten sam: narzędzia, cofnij, a z
        prawej zdjęcia i strona (tło, nowa strona, czyszczenie) schowane pod
        jednym przyciskiem. Dolny pokazuje tylko to, czego potrzebuje
        wybrane narzędzie: rodzaj pióra, grubość i barwy, tryb gumki, krój
        pola tekstowego. Rzadkie rzeczy (własna barwa, krycie) są w menu.
        Na szerokim pełnym ekranie oba rzędy stoją w jednej linii.
      */}
      <div className="hw-bars">
        <div className="editor-toolbar hw-toolbar" role="toolbar" aria-label={words.handwritingToolbar}>
          {(
            [
              ["pen", words.toolMarker, "stylus", "P"],
              ["highlighter", words.toolHighlighter, "ink_highlighter", "M"],
              ["eraser", words.toolEraser, "ink_eraser", "E"],
              ["lasso", words.toolLasso, "lasso_select", "L"],
              ["text", words.toolText, "text_fields", "T"],
              ["shapes", words.toolShapes, "shapes", "S"],
              ["select", words.toolPointer, "arrow_selector_tool", "V"],
              ["hand", words.toolHand, "pan_tool", "H"],
            ] as const
          ).map(([id, label, icon, key]) => (
            <button
              key={id}
              type="button"
              className={`compact icon-only${tool === id ? " on" : ""}`}
              title={`${label} (${key})`}
              aria-label={label}
              aria-pressed={tool === id}
              onClick={() => chooseTool(id)}
            >
              <Icon name={icon} filled={tool === id} />
            </button>
          ))}
          <span className="toolbar-sep" />
          <button
            type="button"
            className="compact icon-only"
            title={`${words.undoLastThing} (Ctrl+Z)`}
            aria-label={words.undoLastThing}
            disabled={!historyState.undo}
            onClick={undo}
          >
            <Icon name="undo" />
          </button>
          <button
            type="button"
            className="compact icon-only"
            title={`${words.redoWord} (Ctrl+Shift+Z)`}
            aria-label={words.redoWord}
            disabled={!historyState.redo}
            onClick={redo}
          >
            <Icon name="redo" />
          </button>
          {touchScreen ? (
            <button
              type="button"
              className={`compact icon-only${fingerPans ? " on" : ""}`}
              title={fingerPans ? words.fingerPans : words.fingerDraws}
              aria-label={fingerPans ? words.fingerPans : words.fingerDraws}
              aria-pressed={fingerPans}
              onClick={toggleFinger}
            >
              <Icon name="touch_app" filled={fingerPans} />
            </button>
          ) : null}

          <span className="hw-context-spacer" />

          {/* Zdjęcia: wysłanie prosto z paska i wstawianie tych już wysłanych. */}
          {uploadAction ? (
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              hidden
              style={{ display: "none" }}
              onChange={onPickFile}
            />
          ) : null}
          {uploadAction || (saved.noteId && pictures.length > 0) ? (
            <ToolbarMenu
              label={words.photoMenu}
              icon={uploading ? "hourglass_top" : "add_photo_alternate"}
              text={<span className="hw-long">{uploading ? words.uploadingWord : words.photoWord}</span>}
              className="hw-photo-menu"
            >
              {(close) => (
                <>
                  {uploadAction ? (
                    <button
                      type="button"
                      className="compact menu-item"
                      disabled={!saved.noteId || uploading}
                      title={saved.noteId ? words.uploadAndPlace : words.drawSomethingFirst}
                      onClick={() => {
                        close();
                        fileRef.current?.click();
                      }}
                    >
                      <Icon name="upload" size={18} />
                      {words.photoFromDisk}
                    </button>
                  ) : null}
                  {!saved.noteId ? <p className="small toolbar-menu-note">{words.drawSomethingFirst}</p> : null}
                  {saved.noteId && pictures.length > 0 ? (
                    <>
                      <MenuHeading>{words.insertAgain}</MenuHeading>
                      {pictures.map((file) => (
                        <button
                          key={file.name}
                          type="button"
                          className="compact menu-item"
                          title={file.name}
                          onClick={() => {
                            close();
                            insertImage(file.name);
                          }}
                        >
                          <Icon name="image" size={18} />
                          <span className="menu-item-text">{file.name}</span>
                        </button>
                      ))}
                    </>
                  ) : null}
                </>
              )}
            </ToolbarMenu>
          ) : null}

          <ToolbarMenu
            label={words.pageMenu}
            icon="article"
            text={<span className="hw-long">{words.pageWord}</span>}
            className="hw-page-menu"
          >
            {(close) => (
              <>
                <MenuHeading>{words.backgroundWord}</MenuHeading>
                <div className="toolbar-menu-choices" role="radiogroup" aria-label={words.backgroundWord}>
                  {(
                    [
                      ["plain", words.bgPlain, "crop_square"],
                      ["lined", words.bgLined, "horizontal_rule"],
                      ["grid", words.bgGrid, "grid_on"],
                      ["dots", words.bgDots, "more_vert"],
                      ["stave", words.bgStave, "music_note"],
                    ] as const
                  ).map(([id, label, icon]) => (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={background === id}
                      className={`compact menu-item${background === id ? " on" : ""}`}
                      onClick={() => setBackground(id)}
                    >
                      <Icon name={icon} size={18} filled={background === id} />
                      {label}
                    </button>
                  ))}
                </div>
                <span className="toolbar-menu-sep" />
                <button
                  type="button"
                  className="compact menu-item"
                  title={words.addPageHint}
                  onClick={() => {
                    close();
                    addPage();
                  }}
                >
                  <Icon name="note_add" size={18} />
                  {words.addPageWord}
                </button>
                <button
                  type="button"
                  className="compact menu-item danger"
                  onClick={() => {
                    close();
                    setAskingClear(pages[pageNow()]?.id ?? null);
                  }}
                >
                  <Icon name="delete_sweep" size={18} />
                  {words.clearPage}
                </button>
                <button
                  type="button"
                  className="compact menu-item danger"
                  disabled={pages.length <= 1}
                  onClick={() => {
                    close();
                    setAskingRemove(pages[pageNow()]?.id ?? null);
                  }}
                >
                  <Icon name="delete" size={18} />
                  {words.removePage}
                </button>
              </>
            )}
          </ToolbarMenu>
        </div>

        <div className="editor-toolbar hw-toolbar hw-context" role="toolbar" aria-label={words.toolOptions}>
          {tool === "pen"
            ? (
                [
                  ["pen", words.toolPen, "stylus", "P"],
                  ["fineliner", words.toolFineliner, "edit", "F"],
                  ["pencil", words.toolPencil, "draw", "O"],
                  ["dashed", words.toolDashed, "line_style", "D"],
                ] as const
              ).map(([kind, label, icon, key]) => (
                // Wybrany rodzaj ma podpis, pozostałe same ikony - widać, czym
                // się pisze, a rząd zostaje krótki.
                <button
                  key={kind}
                  type="button"
                  className={`compact${pen.penKind === kind ? " on" : " icon-only"}`}
                  title={`${label} (${key})`}
                  aria-label={label}
                  aria-pressed={pen.penKind === kind}
                  onClick={() => choosePen(kind)}
                >
                  <Icon name={icon} size={pen.penKind === kind ? 18 : 20} filled={pen.penKind === kind} />
                  {pen.penKind === kind ? <span className="hw-long">{label}</span> : null}
                </button>
              ))
            : null}

          {tool === "shapes" ? (
            <>
              {shapeKinds(words).map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  className={`compact icon-only${shapeKind === entry.id ? " on" : ""}`}
                  title={entry.label}
                  aria-label={entry.label}
                  aria-pressed={shapeKind === entry.id}
                  onClick={() => setShapeKind(entry.id)}
                >
                  <Icon name={entry.icon} filled={shapeKind === entry.id} />
                </button>
              ))}
              <button
                type="button"
                className={`compact icon-only${shapeFilled ? " on" : ""}`}
                title={shapeFilled ? words.shapeFillOff : words.shapeFillOn}
                aria-label={shapeFilled ? words.shapeFillOff : words.shapeFillOn}
                aria-pressed={shapeFilled}
                onClick={() => setShapeFilled((on) => !on)}
              >
                <Icon name="format_color_fill" filled={shapeFilled} />
              </button>
              <button
                type="button"
                className={`compact icon-only${squareLock ? " on" : ""}`}
                title={words.shapeSquareLock}
                aria-label={words.shapeSquareLock}
                aria-pressed={squareLock}
                onClick={() => setSquareLock((on) => !on)}
              >
                <Icon name="square_foot" filled={squareLock} />
              </button>
              {selectedShape ? (
                <button
                  type="button"
                  className="compact icon-only danger"
                  title={`${words.shapeRemove} (Delete)`}
                  aria-label={words.shapeRemove}
                  onClick={() => removeShape(selectedShape)}
                >
                  <Icon name="delete" />
                </button>
              ) : null}
            </>
          ) : null}

          {tool === "pen" || tool === "shapes" || tool === "highlighter" ? (
            <>
              <span className="toolbar-sep" />
              <span className="hw-widths hw-wide-only" role="group" aria-label={words.widthWord}>
                {widthButtons}
              </span>
              {/* Telefon: grubości pod jednym przyciskiem z kreską bieżącej grubości. */}
              <ToolbarMenu
                label={words.widthWord}
                className="hw-narrow-only"
                face={
                  <span
                    className="hw-width-line"
                    style={{ height: Math.max(1, Math.min(14, currentWidth)) }}
                    aria-hidden="true"
                  />
                }
              >
                <div className="toolbar-menu-row">{widthButtons}</div>
              </ToolbarMenu>
            </>
          ) : null}

          {tool === "eraser" ? (
            <>
              <button
                type="button"
                className={`compact${!pen.eraserWhole ? " on" : ""}`}
                title={words.eraserPartHint}
                aria-label={words.eraserPart}
                aria-pressed={!pen.eraserWhole}
                onClick={() => updatePen({ eraserWhole: false })}
              >
                <Icon name="ink_eraser" size={18} filled={!pen.eraserWhole} />
                <span className="hw-long">{words.eraserPart}</span>
              </button>
              <button
                type="button"
                className={`compact${pen.eraserWhole ? " on" : ""}`}
                title={words.eraserWholeHint}
                aria-label={words.eraserWhole}
                aria-pressed={pen.eraserWhole}
                onClick={() => updatePen({ eraserWhole: true })}
              >
                <Icon name="gesture" size={18} filled={pen.eraserWhole} />
                <span className="hw-long">{words.eraserWhole}</span>
              </button>
              <span className="toolbar-sep" />
              {ERASER_RADII.map((value) => (
                <button
                  key={value}
                  type="button"
                  className={`compact icon-only${pen.eraserRadius === value ? " on" : ""}`}
                  title={`${words.sizeWord} ${value}`}
                  aria-label={`${words.sizeWord} ${value}`}
                  aria-pressed={pen.eraserRadius === value}
                  onClick={() => updatePen({ eraserRadius: value })}
                >
                  <span className="hw-eraser-dot" style={{ width: 4 + value / 2, height: 4 + value / 2 }} />
                </button>
              ))}
            </>
          ) : null}

          {tool === "lasso" ? (
            <>
              <button
                type="button"
                className="compact"
                disabled={!selection}
                onClick={cutSelection}
                title={`${words.cutWord} (Ctrl+X)`}
                aria-label={words.cutWord}
              >
                <Icon name="content_cut" size={18} />
                <span className="hw-long">{words.cutWord}</span>
              </button>
              <button
                type="button"
                className="compact"
                disabled={!selection}
                onClick={() => copySelection()}
                title={`${words.copyWord} (Ctrl+C)`}
                aria-label={words.copyWord}
              >
                <Icon name="content_copy" size={18} />
                <span className="hw-long">{words.copyWord}</span>
              </button>
              <button
                type="button"
                className="compact"
                disabled={!clipReady}
                onClick={() => paste()}
                title={`${words.pasteWord} (Ctrl+V)`}
                aria-label={words.pasteWord}
              >
                <Icon name="content_paste" size={18} />
                <span className="hw-long">{words.pasteWord}</span>
              </button>
              <button
                type="button"
                className="compact danger"
                disabled={!selection}
                onClick={deleteSelection}
                title={`${words.deleteWord} (Delete)`}
                aria-label={words.deleteWord}
              >
                <Icon name="delete" size={18} />
                <span className="hw-long">{words.deleteWord}</span>
              </button>
              <span className="small hw-context-label" title={selection ? undefined : words.lassoHint}>
                {selection ? selectedSummary(words, pickedCount(selection)) : words.lassoShortHint}
              </span>
            </>
          ) : null}

          {tool === "text" ? (
            <>
              <select
                aria-label={words.fontLabel}
                title={words.fontLabel}
                value={textStyle.font}
                onChange={(event) => styleText({ font: event.target.value })}
                className="hw-select"
              >
                <option value="body">{words.fontBody}</option>
                <option value="heading">{words.fontHeading}</option>
                <option value="mono">{words.fontMono}</option>
              </select>
              <button
                type="button"
                className="compact icon-only"
                title={words.smallerTextWord}
                aria-label={words.smallerTextWord}
                onClick={() => styleText({ fontSize: stepIn(TEXT_SIZES, textStyle.fontSize, -1) })}
              >
                <Icon name="text_decrease" />
              </button>
              <SizeInput
                className="hw-text-size"
                value={textStyle.fontSize}
                min={TEXT_SIZES[0]}
                max={TEXT_SIZES[TEXT_SIZES.length - 1]}
                label={words.textSizeLabel}
                step={(size, direction) => stepIn(TEXT_SIZES, size, direction)}
                onCommit={(size) => styleText({ fontSize: size })}
              />
              <button
                type="button"
                className="compact icon-only"
                title={words.largerTextWord}
                aria-label={words.largerTextWord}
                onClick={() => styleText({ fontSize: stepIn(TEXT_SIZES, textStyle.fontSize, 1) })}
              >
                <Icon name="text_increase" />
              </button>
              <span className="toolbar-sep" />
              {(
                [
                  ["bold", words.bold, "format_bold"],
                  ["italic", words.italic, "format_italic"],
                  ["underline", words.underline, "format_underlined"],
                ] as const
              ).map(([key, label, icon]) => (
                <button
                  key={key}
                  type="button"
                  className={`compact icon-only${textStyle[key] ? " on" : ""}`}
                  title={label}
                  aria-label={label}
                  aria-pressed={textStyle[key]}
                  onClick={() => styleText({ [key]: !textStyle[key] })}
                >
                  <Icon name={icon} />
                </button>
              ))}
              <span className="toolbar-sep" />
              {(
                [
                  ["left", words.alignLeft, "format_align_left"],
                  ["center", words.alignCentre, "format_align_center"],
                  ["right", words.alignRight, "format_align_right"],
                ] as const
              ).map(([key, label, icon]) => (
                <button
                  key={key}
                  type="button"
                  className={`compact icon-only${textStyle.align === key ? " on" : ""}`}
                  title={label}
                  aria-label={label}
                  aria-pressed={textStyle.align === key}
                  onClick={() => styleText({ align: key })}
                >
                  <Icon name={icon} />
                </button>
              ))}
              <button
                type="button"
                className={`compact icon-only${textStyle.background ? " on" : ""}`}
                title={words.textBackground}
                aria-label={words.textBackground}
                aria-pressed={textStyle.background}
                onClick={() => styleText({ background: !textStyle.background })}
              >
                <Icon name="format_color_fill" filled={textStyle.background} />
              </button>
              {activeText ? (
                <button
                  type="button"
                  className="compact icon-only danger"
                  title={words.removeTextBox}
                  aria-label={words.removeTextBox}
                  onClick={removeActiveText}
                >
                  <Icon name="delete" />
                </button>
              ) : null}
            </>
          ) : null}

          {tool === "pen" || tool === "highlighter" || tool === "shapes" || tool === "text" ? (
            <>
              <span className="toolbar-sep" />
              <span className="hw-swatches hw-wide-only" role="group" aria-label={words.inkColourGroup}>
                {colourSwatches}
                <ToolbarMenu label={words.colourMenu} icon="palette" panelClassName="hw-colour-panel">
                  {ownColourControls}
                </ToolbarMenu>
              </span>
              {/* Telefon: barwy pod jednym przyciskiem w bieżącej barwie. */}
              <ToolbarMenu
                label={words.inkColourGroup}
                className="hw-narrow-only"
                swatch={displayInkColor(color)}
                panelClassName="hw-colour-panel"
              >
                <div className="toolbar-menu-row">{colourSwatches}</div>
                <span className="toolbar-menu-sep" />
                {ownColourControls}
              </ToolbarMenu>
            </>
          ) : null}

          {tool === "select" ? (
            selectedImage ? (
              <button
                type="button"
                className="compact danger"
                title={`${words.removeSelectedPhoto} (Delete)`}
                onClick={() => removeImage(selectedImage)}
              >
                <Icon name="hide_image" size={18} />
                {words.removeSelectedPhoto}
              </button>
            ) : (
              <span className="small hw-context-label">{words.toolPointer}</span>
            )
          ) : null}
          {tool === "hand" ? <span className="small hw-context-label">{words.toolHand}</span> : null}
          {tool === "text" && !activeText ? (
            <span className="small hw-context-label" title={words.textHint}>
              {words.textShortHint}
            </span>
          ) : null}
        </div>
      </div>

      {askingClear ? (
        <ConfirmDialog
          question={words.confirmClearPage}
          confirmLabel={words.clearPage}
          danger
          onCancel={() => {
            setAskingClear(null);
            refocus();
          }}
          onConfirm={() => {
            const pageId = askingClear;
            setAskingClear(null);
            clearPage(pageId);
            refocus();
          }}
        />
      ) : null}
      {askingRemove ? (
        <ConfirmDialog
          question={confirmRemovePage(words, pageIndexOf(askingRemove) + 1)}
          confirmLabel={words.removePage}
          danger
          onCancel={() => {
            setAskingRemove(null);
            refocus();
          }}
          onConfirm={() => {
            const pageId = askingRemove;
            setAskingRemove(null);
            removePage(pageId);
            refocus();
          }}
        />
      ) : null}

      <div
        ref={frameRef}
        data-menu-guard=""
        className="hw-frame"
        role="application"
        aria-label={words.handwritingCanvas}
        style={{ cursor }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={(event) => {
          if (event.pointerType !== "touch") hideEraserRing();
        }}
        onContextMenu={(event) => event.preventDefault()}
      >
        {view ? (
          <div
            className="hw-world"
            style={{
              width: layout.width,
              height: layout.height,
              transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`,
            }}
          >
            {pages.map((page, index) => {
              const placed = layout.pages[index];
              const width = placed.width;
              const height = placed.height;
              const pageDraft = draft?.pageId === page.id ? draft.stroke : null;
              const pageShape = draftShape?.pageId === page.id ? draftShape.shape : null;
              const shapeHere = chosenShape && chosenShape.pageIndex === index ? chosenShape.shape : null;
              const imageHere =
                tool === "select"
                  ? (page.images ?? []).find((entry) => entry.id === selectedImage) ?? null
                  : null;
              const shapeOverlay = shapeHere ? shapeFrame(shapeHere, zoom) : null;
              const handle = HANDLE_PX / zoom;
              return (
                <div
                  key={page.id}
                  className="hw-page"
                  style={{ left: placed.left, top: placed.top, width, height }}
                >
                  <SheetPage
                    page={page}
                    noteBackground={background}
                    imageUrl={imageUrl}
                    hidden={
                      dragging?.pageId === page.id
                        ? draggedIds
                        : activeText?.pageId === page.id
                          ? activeTextIds
                          : null
                    }
                  />
                  <svg
                    className="hw-overlay"
                    viewBox={`0 0 ${width} ${height}`}
                    width={width}
                    height={height}
                    aria-hidden="true"
                  >
                    {lasso?.pageId === page.id && lasso.points.length >= 4 ? (
                      <path
                        d={`M ${lasso.points[0]} ${lasso.points[1]}${lasso.points
                          .slice(2)
                          .map((value, at) => (at % 2 === 0 ? ` L ${value}` : ` ${value}`))
                          .join("")} Z`}
                        className="hw-lasso"
                      />
                    ) : null}
                    {selection?.pageId === page.id && !dragging
                      ? (() => {
                          const box = itemsOutline(pickedItems(page, selection));
                          if (!box) return null;
                          const pad = 6 / zoom;
                          return (
                            <rect
                              x={box.left - pad}
                              y={box.top - pad}
                              width={box.right - box.left + 2 * pad}
                              height={box.bottom - box.top + 2 * pad}
                              className="hw-frame-line hw-selection"
                            />
                          );
                        })()
                      : null}
                    {activeText?.pageId === page.id
                      ? (() => {
                          const box = (page.texts ?? []).find((entry) => entry.id === activeText.id);
                          if (!box) return null;
                          const handle = HANDLE_PX / zoom;
                          return (
                            <g>
                              <rect
                                x={box.x}
                                y={box.y}
                                width={box.width}
                                height={box.height}
                                className="hw-frame-line"
                              />
                              <rect
                                x={box.x + box.width - handle}
                                y={box.y + box.height - handle}
                                width={handle * 2}
                                height={handle * 2}
                                rx={handle / 3}
                                className="hw-handle"
                              />
                            </g>
                          );
                        })()
                      : null}
                    {pageShape ? <ShapeMark shape={pageShape} /> : null}
                    {pageDraft ? <DraftMark stroke={pageDraft} pathRef={draftPathRef} /> : null}
                    {shapeOverlay ? (
                      <g>
                        <path
                          d={
                            `M ${shapeOverlay.handles[0].x} ${shapeOverlay.handles[0].y}` +
                            shapeOverlay.handles
                              .slice(1)
                              .map((point) => ` L ${point.x} ${point.y}`)
                              .join("") +
                            (shapeOverlay.handles.length > 2 ? " Z" : "")
                          }
                          className="hw-frame-line"
                        />
                        <line
                          x1={shapeOverlay.middle.x}
                          y1={shapeOverlay.middle.y}
                          x2={shapeOverlay.rotate.x}
                          y2={shapeOverlay.rotate.y}
                          className="hw-frame-line solid"
                        />
                        <circle
                          cx={shapeOverlay.rotate.x}
                          cy={shapeOverlay.rotate.y}
                          r={handle}
                          className="hw-handle"
                        />
                        {shapeOverlay.handles.map((point, at) => (
                          <circle key={at} cx={point.x} cy={point.y} r={handle} className="hw-handle" />
                        ))}
                      </g>
                    ) : null}
                    {imageHere ? (
                      <g>
                        <rect
                          x={imageHere.x}
                          y={imageHere.y}
                          width={imageHere.width}
                          height={imageHere.height}
                          className="hw-frame-line"
                        />
                        <rect
                          x={imageHere.x + imageHere.width - handle}
                          y={imageHere.y + imageHere.height - handle}
                          width={handle * 2}
                          height={handle * 2}
                          rx={handle / 3}
                          className="hw-handle"
                        />
                      </g>
                    ) : null}
                  </svg>
                  {activeText?.pageId === page.id
                    ? (() => {
                        const box = (page.texts ?? []).find((entry) => entry.id === activeText.id);
                        if (!box) return null;
                        return (
                          <textarea
                            ref={textAreaRef}
                            className="hw-text-edit"
                            aria-label={words.toolText}
                            value={box.text ?? ""}
                            onChange={onTextInput}
                            onKeyDown={(event) => {
                              if (event.key === "Escape") {
                                // Esc kończy pisanie w polu - pełny ekran zostaje.
                                event.preventDefault();
                                event.stopPropagation();
                                endTextEdit();
                                rootRef.current?.focus({ preventScroll: true });
                              }
                            }}
                            spellCheck
                            style={{
                              ...textBoxStyle(box),
                              position: "absolute",
                              left: box.x,
                              top: box.y,
                              width: box.width,
                              height: box.height,
                            }}
                          />
                        );
                      })()
                    : null}
                </div>
              );
            })}
            {dragging
              ? (() => {
                  const index = pages.findIndex((entry) => entry.id === dragging.pageId);
                  const placed = layout.pages[index];
                  if (!placed) return null;
                  const box = itemsOutline(dragging.items);
                  const pad = 6 / zoom;
                  return (
                    <svg
                      className="hw-drag"
                      width={layout.width}
                      height={layout.height}
                      viewBox={`0 0 ${layout.width} ${layout.height}`}
                      aria-hidden="true"
                    >
                      <g transform={`translate(${placed.left + dragging.dx} ${placed.top + dragging.dy})`}>
                        <ItemMarks
                          images={dragging.items.images}
                          shapes={dragging.items.shapes}
                          strokes={dragging.items.strokes}
                          texts={dragging.items.texts}
                          imageUrl={imageUrl}
                        />
                        {box ? (
                          <rect
                            x={box.left - pad}
                            y={box.top - pad}
                            width={box.right - box.left + 2 * pad}
                            height={box.bottom - box.top + 2 * pad}
                            className="hw-frame-line hw-selection"
                          />
                        ) : null}
                      </g>
                    </svg>
                  );
                })()
              : null}
          </div>
        ) : null}

        <div ref={eraserRingRef} className="hw-eraser-ring" aria-hidden="true" />

        <div
          className="hw-dock hw-dock-pages"
          onPointerDown={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            className="compact icon-only"
            disabled={shownPage <= 0}
            onClick={() => showPage(Math.max(0, shownPage - 1))}
            title={words.previousPage}
            aria-label={words.previousPage}
          >
            <Icon name="chevron_left" />
          </button>
          <span className="small hw-dock-label" aria-live="polite">
            <span className="hw-long">{words.pageWord} </span>
            {shownPage + 1}
            <span className="hw-long"> {words.ofWord} </span>
            <span className="hw-short">/</span>
            {pageCount}
          </span>
          <button
            type="button"
            className="compact icon-only"
            disabled={shownPage >= pageCount - 1}
            onClick={() => showPage(Math.min(pageCount - 1, shownPage + 1))}
            title={words.nextPage}
            aria-label={words.nextPage}
          >
            <Icon name="chevron_right" />
          </button>
          <button
            type="button"
            className="compact icon-only"
            onClick={addPage}
            title={words.addPageHint}
            aria-label={words.addPageWord}
          >
            <Icon name="add" />
          </button>
        </div>

        <div
          className="hw-dock hw-dock-zoom"
          onPointerDown={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            className="compact icon-only hw-zoom-step"
            onClick={() => zoomBy(1 / ZOOM_STEP)}
            title={`${words.zoomOutWord} (Ctrl −)`}
            aria-label={words.zoomOutWord}
          >
            <Icon name="zoom_out" />
          </button>
          <button
            type="button"
            className="compact hw-dock-label"
            onClick={actualSize}
            title={words.zoomActualSize}
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            className="compact icon-only hw-zoom-step"
            onClick={() => zoomBy(ZOOM_STEP)}
            title={`${words.zoomInWord} (Ctrl +)`}
            aria-label={words.zoomInWord}
          >
            <Icon name="zoom_in" />
          </button>
          <button
            type="button"
            className="compact icon-only"
            onClick={fitWidth}
            title={`${words.zoomFitWidth} (Ctrl 0)`}
            aria-label={words.zoomFitWidth}
          >
            <Icon name="fit_screen" />
          </button>
          <button
            type="button"
            className="compact icon-only"
            onClick={fullscreen ? leaveFullscreen : enterFullscreen}
            title={fullscreen ? words.fullscreenOff : words.fullscreenOn}
            aria-label={fullscreen ? words.fullscreenOff : words.fullscreenOn}
          >
            <Icon name={fullscreen ? "fullscreen_exit" : "fullscreen"} />
          </button>
          <button
            type="button"
            className={`compact icon-only hw-zoom-step${showShortcuts ? " on" : ""}`}
            onClick={() => setShowShortcuts((open) => !open)}
            title={`${words.shortcutsWord} (?)`}
            aria-label={words.shortcutsWord}
            aria-expanded={showShortcuts}
          >
            <Icon name="keyboard" />
          </button>
        </div>

        {showShortcuts ? (
          <div
            className="hw-help"
            role="dialog"
            aria-label={words.shortcutsWord}
            onPointerDown={(event) => event.stopPropagation()}
          >
            <div className="row-spread">
              <p className="eyebrow" style={{ margin: 0 }}>
                {words.shortcutsWord}
              </p>
              <button
                type="button"
                className="compact icon-only"
                onClick={() => setShowShortcuts(false)}
                aria-label={words.closeWord}
                title={words.closeWord}
              >
                <Icon name="close" />
              </button>
            </div>
            <dl className="hw-help-list">
              {shortcutRows(words).map(([keys, what]) => (
                <div key={what}>
                  <dt>
                    {/*
                      Skrót (np. Ctrl + Shift + Z) nigdy nie łamie się w środku -
                      wiersz może przejść do następnej linii tylko przy „/",
                      między skrótami.
                    */}
                    {combos(keys).map((combo, at) => (
                      <span key={at}>
                        {at > 0 ? <span className="hw-help-or"> / </span> : null}
                        <span className="hw-combo">
                          {combo.map((part, index) =>
                            part === "+" ? <span key={index}> + </span> : <kbd key={index}>{part}</kbd>,
                          )}
                        </span>
                      </span>
                    ))}
                  </dt>
                  <dd>{what}</dd>
                </div>
              ))}
            </dl>
          </div>
        ) : null}
      </div>

      {/* Błąd zapisu i odmowa wysłania zdjęcia stoją przy przycisku zapisu. */}
      {(state.error ?? uploadState.error) && !fullscreen ? (
        <p className="error" style={{ margin: "10px 0" }}>
          {state.error ?? uploadState.error}
        </p>
      ) : null}

      {fullscreen ? null : (
        <div className="save-row">
          {saveButton}
          {saveStatus}
          <span className="small hw-hint">{words.deskHint}</span>
        </div>
      )}
    </form>
  );
}
