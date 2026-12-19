"use client";

import { NewNoteFolderField } from "@/components/NewNoteFolderField";
import type { NewNoteFolder } from "@/lib/new-note-folder";
import {
  startTransition,
  useActionState,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  createMindEdge,
  createMindNode,
  type MindMapBody,
} from "@/lib/mindmap-note";
import {
  argbFromHex,
  cssAlign,
  cssFont,
  displayInkColor,
  hexFromArgb,
  type MindEdge,
  type MindNode,
  type Stroke,
} from "@/lib/document";
import { FOLDER_COLOURS, folderColour, folderTint, lookLabel } from "@/lib/folder-look";
import {
  draggedFarEnough,
  fitInkLabel,
  hiddenDescendants,
  inkLabelPath,
  mindNodeTint,
  nodeNear,
  usesPaletteColour,
  visibleMindNodes,
} from "@/lib/mindmap-look";
import { Icon } from "@/components/Icon";
import { MenuHeading, ToolbarMenu } from "@/components/ToolbarMenu";
import { useWords } from "@/components/LanguageProvider";
import { mapTally, type Words } from "@/lib/i18n";
import { SaveStatus } from "@/components/SaveStatus";
import { safeAction } from "@/components/safe-action";
import { useAutosave } from "@/components/useAutosave";
import { useSavedNote } from "@/components/useSavedNote";
import { useLiveNote } from "@/components/useLiveNote";
import { LivePresence } from "@/components/LivePresence";
import type { Json } from "@/lib/live/merge";
import type { NoteDocument } from "@/lib/document";
import { useNoteFlush } from "@/components/NoteSync";
import { nodeGrowth } from "@/components/measureNodeText";
import { arrangeMindMap, makeRoom } from "@/lib/mindmap-layout";
import { TITLE_LIMIT } from "@/lib/note-title";
import { BackField } from "@/components/BackField";
import { MindInkDialog } from "@/components/MindInkDialog";
import { SizeInput } from "@/components/SizeInput";

type ActionResult = {
  error?: string;
  success?: string;
  version?: number;
  noteId?: string;
  conflict?: boolean;
};
type Action = (previous: ActionResult, data: FormData) => Promise<ActionResult>;

const GAP_X = 64;
const GAP_Y = 20;
const MIN_ZOOM = 0.2;
const MAX_ZOOM = 4;
const MIN_W = 80;
const MIN_H = 40;
/** Rozmiar pisma w węźle - ten sam przedział co suwak w aplikacji. */
const MIN_FONT = 8;
const MAX_FONT = 48;
/** Od tylu pikseli ruchu przytrzymanie tła przestaje być kliknięciem. */
const PAN_SLOP = 4;
/**
 * Jak długo po wejściu na pełny ekran (i wyjściu z niego) plansza trzyma
 * środek mapy w miejscu. Przeglądarka powiększa okno w dwóch krokach, więc
 * jeden pomiar to za mało.
 */
const RECENTRE_MS = 1500;

/** Pola węzła, po których hasło może przestać się mieścić w pudełku. */
const GROWING = ["text", "font", "fontSize", "bold", "italic"] as const;

function nodeFonts(words: Words): { id: string; label: string }[] {
  return [
    { id: "body", label: words.fontBody },
    { id: "heading", label: words.fontHeading },
    { id: "mono", label: words.fontMono },
  ];
}

/** Pole do pisania - tam klawisze należą do niego, nie do planszy. */
function typingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  if (tag === "TEXTAREA" || tag === "SELECT") return true;
  if (tag !== "INPUT") return false;
  const type = (target as HTMLInputElement).type;
  return !["button", "checkbox", "radio", "range", "color", "submit", "reset", "file"].includes(type);
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** Skróty mapy: każdy wiersz to kilka kombinacji (łamią się tylko między nimi). */
function mapShortcuts(words: Words): [string[][], string][] {
  return [
    [[[words.mmKeyDoubleClick]], words.mmScDoubleClick],
    [[["Enter"]], words.mmScEnter],
    [[["Tab"]], words.mmScTab],
    [[["Delete"]], words.mmScDelete],
    [[["Ctrl", "+", "Z"]], words.undoLastThing],
    [[["Ctrl", "+", "Y"], ["Ctrl", "+", "Shift", "+", "Z"]], words.redoWord],
    [[[words.mmKeyDrag], [words.keyWheel]], words.mmScPan],
    [[["Ctrl", "+", words.keyWheel]], words.scZoom],
    [[["Esc"]], words.mmScEscape],
    [[["Ctrl", "+", "S"]], words.save],
  ];
}

type Snapshot = { nodes: MindNode[]; edges: MindEdge[] };

/** Linia ciągnięta od węzła: jeszcze jej nie ma w mapie. */
type DragLine = { fromId: string; x: number; y: number; targetId: string | null };

/** Część notatki, którą edytor mapy scala na żywo. Widok (przesunięcie,
 *  przybliżenie) zostaje każdemu jego własny. */
type MindPiece = { title: string; nodes: MindNode[]; edges: MindEdge[] };

function mindPiece(document: Json): MindPiece | null {
  if (!document || typeof document !== "object" || Array.isArray(document)) return null;
  const note = document as unknown as NoteDocument;
  return {
    title: note.title ?? "",
    nodes: note.mindMap?.nodes ?? [],
    edges: note.mindMap?.edges ?? [],
  };
}

export function MindMapEditor({
  action,
  noteId,
  version,
  title,
  initial,
  autoSave = true,
  submitLabel,
  newNoteFolder,
  token,
}: {
  /** Odnośnik, którym ktoś wszedł - edycja na żywo idzie wtedy przez niego. */
  token?: string;
  action: Action;
  noteId?: string;
  version?: number;
  title: string;
  initial: MindMapBody;
  /** Ustawienie konta: mapa zapisuje się sama po chwili spokoju. */
  autoSave?: boolean;
  submitLabel: string;
  /**
   * Tylko przy zakładaniu notatki: wybór folderu, w którym ma powstać.
   * Znika po pierwszym zapisie - dalej folder zmienia się w bibliotece.
   */
  newNoteFolder?: NewNoteFolder;
}) {
  const words = useWords();
  const english = words.locale === "en-GB";
  const gridId = `mm-grid-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  // safeAction: zapis, który nie doszedł do serwera (stara karta po wdrożeniu,
  // zerwane łącze), wraca jako zwykły błąd zamiast zabierać mapę z ekranem.
  const [state, submit, busy] = useActionState<ActionResult, FormData>(
    safeAction(action, { error: words.saveLost }, { error: words.saveOutdated }),
    {},
  );

  // Autozapis jak w aplikacji: mapa zapisuje się sama po chwili spokoju.
  // Sam zegar siedzi niżej, bo potrzebuje historii zmian.
  const formRef = useRef<HTMLFormElement | null>(null);
  const saved = useSavedNote({ noteId, version, state });
  const [noteTitle, setNoteTitle] = useState(title);

  const [nodes, setNodes] = useState<MindNode[]>(initial.nodes);
  const [edges, setEdges] = useState<MindEdge[]>(initial.edges);
  // Na wejściu nic nie jest zaznaczone (jak w aplikacji) - panel węzła
  // pojawia się dopiero po kliknięciu i nie zasłania mapy od progu.
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  /*
    Łączenie jak w aplikacji: tryb zostaje włączony po pierwszej linii, bo
    jedna myśl łączy się zwykle z kilkoma naraz. Źródło to węzeł zaznaczony
    w chwili włączenia trybu - klikanie kolejnych węzłów go nie przestawia.
  */
  const [connecting, setConnecting] = useState(false);
  const [connectFrom, setConnectFrom] = useState<string | null>(null);
  /** Kliknięta linia: pokazuje się przy niej „Rozłącz" (zamiast kasować od razu). */
  const [selectedEdge, setSelectedEdge] = useState<string | null>(null);
  const [dragLine, setDragLine] = useState<DragLine | null>(null);
  /** Węzeł albo jego rozmiar właśnie jedzie pod kursorem - pasek węzła znika. */
  const [moving, setMoving] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  /** Węzeł, któremu właśnie pisze się podpis rysikiem. */
  const [inkFor, setInkFor] = useState<string | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [panning, setPanning] = useState(false);
  const [viewX, setViewX] = useState(initial.viewX);
  const [viewY, setViewY] = useState(initial.viewY);
  const [zoom, setZoom] = useState(
    Number.isFinite(initial.zoom) && initial.zoom > 0 ? initial.zoom : 1,
  );

  const [past, setPast] = useState<Snapshot[]>([]);
  const [future, setFuture] = useState<Snapshot[]>([]);

  const drag = useRef<{ id: string; ox: number; oy: number; moved: boolean } | null>(null);
  const resize = useRef<{ id: string; ox: number; oy: number; moved: boolean } | null>(null);
  const pan = useRef<{
    pointer: number;
    sx: number;
    sy: number;
    vx: number;
    vy: number;
    moved: boolean;
    /** Kliknięcie lewym przyciskiem w puste miejsce odznacza węzeł. */
    tap: boolean;
  } | null>(null);
  /** Palce (i inne wskaźniki) na tle planszy - dwa naraz to szczypanie. */
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ distance: number; zoom: number; worldX: number; worldY: number } | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const [barBox, setBarBox] = useState({ width: 0, height: 0 });
  const boxRef = useRef<HTMLDivElement | null>(null);
  const editingRef = useRef<HTMLTextAreaElement | null>(null);
  const browserFullscreen = useRef(false);
  const recentreUntil = useRef(0);
  const boardSize = useRef({ width: 0, height: 0 });
  /**
   * Pisanie hasła albo wybieranie barwy z tęczy przeglądarki trwa: do historii
   * trafia jeden krok na całe pisanie (do opuszczenia pola), a nie po jednym
   * na literę czy mijany odcień.
   */
  const continuing = useRef(false);
  /*
    Plansza ma tyle pikseli, ile naprawdę zajmuje - nie sztywne 960×540.
    Tamten kadr był znaczkiem pocztowym: przybliżanie i przesuwanie liczyły się
    do innego prostokąta niż ten na ekranie, więc mapa na WWW rozjeżdżała się
    względem tabletu (ten sam rodzaj usterki co zoom kontra pismo na Androidzie).
  */
  const [boardW, setBoardW] = useState(0);
  const [boardH, setBoardH] = useState(0);

  const payload = useMemo(
    () => JSON.stringify({ nodes, edges, viewX, viewY, zoom }),
    [nodes, edges, viewX, viewY, zoom],
  );

  // Nowej mapy nie zakładamy, dopóki człowiek jej nie tknął - inaczej samo
  // wejście na „nowa mapa" zostawiałoby w bibliotece pustą notatkę. Niepusta
  // historia cofania to najprostszy dowód, że coś się w mapie zmieniło.
  const autosaves = Boolean(saved.noteId) || past.length > 0;
  /*
    Edycja na żywo: węzły i krawędzie dopisane gdzie indziej (inna karta,
    tablet) wchodzą do mapy bez odświeżania. Zmiany z obu stron scala
    merge3 - po identyfikatorach węzłów, więc dwa nowe węzły zostają oba.
  */
  const markAfterRender = useRef(false);
  const live = useLiveNote<MindPiece>({
    noteId: saved.noteId,
    token,
    version: saved.version,
    initial: { title, nodes: initial.nodes, edges: initial.edges },
    pieceOf: mindPiece,
    read: () => ({ title: noteTitle, nodes, edges }),
    write: (merged, info) => {
      setNoteTitle(merged.title);
      setNodes(merged.nodes);
      setEdges(merged.edges);
      if (editingId && !merged.nodes.some((node) => node.id === editingId)) setEditingId(null);
      // Bez własnych niezapisanych zmian nie ma czego odsyłać - to, co
      // przyszło, serwer już ma.
      if (info.clean) markAfterRender.current = true;
    },
  });
  const baseVersion = Math.max(saved.version ?? 0, live.version ?? 0);

  const { dirty, markSent } = useAutosave({
    formRef,
    enabled: autosaves,
    auto: autoSave,
    busy,
    // Ktoś jeszcze pisze w tej notatce - zmiana ma do niego dojść od razu,
    // nie po sekundzie ciszy. Kto pisze sam, zapisuje jak dotąd.
    tickMs: live.people.length > 0 ? 300 : undefined,
    quietMs: live.people.length > 0 ? 300 : undefined,
    save: (data) => {
      live.sending({ title: noteTitle, nodes, edges });
      startTransition(() => submit(data));
    },
  });

  useEffect(() => {
    if (!markAfterRender.current) return;
    markAfterRender.current = false;
    markSent();
  }, [nodes, edges, noteTitle, markSent]);

  // Zapis odbił się od nowszej wersji: dociągamy zmianę, scalamy, a autozapis
  // wyśle całość jeszcze raz - bez straszenia człowieka komunikatem.
  useEffect(() => {
    if (state.conflict && live.status !== "off") live.resync();
  }, [state, live.status, live.resync]);
  const shownError = state.conflict && live.status !== "off" ? undefined : state.error;

  /*
    Zapis na żądanie asystenta. Nie idzie przez `flush` z autozapisu, bo tamten
    odmawia w dwóch sytuacjach, które są tu właśnie te najważniejsze: gdy nic
    się nie zmieniło i gdy notatki jeszcze nie ma. KajetAI czyta mapę z bazy,
    więc mapa musi tam być - także wtedy, gdy powstała minutę temu i nikt jej
    nie nazwał. `autosave=1` zostawia człowieka na tej samej stronie.
  */
  const saveForAssistant = useCallback((): boolean => {
    const form = formRef.current;
    if (!form) return false;
    // Zapis już leci - jego odpowiedź i tak przyjdzie, nie ma po co wysyłać dwóch.
    if (busy) return true;
    markSent();
    live.sending({ title: noteTitle, nodes, edges });
    const data = new FormData(form);
    data.set("autosave", "1");
    startTransition(() => submit(data));
    return true;
  }, [busy, markSent, submit, live, noteTitle, nodes, edges]);
  useNoteFlush(saveForAssistant);

  /*
    Zapis przyciskiem idzie tą samą drogą co autozapis. Gdyby szedł przez
    action={...} formularza, React po każdym zapisie czyściłby pola formularza.
  */
  function saveNow() {
    const form = formRef.current;
    if (!form || busy) return;
    markSent();
    live.sending({ title: noteTitle, nodes, edges });
    startTransition(() => submit(new FormData(form)));
  }

  const selected = nodes.find((node) => node.id === selectedId) ?? null;
  const byId = useMemo(() => new Map(nodes.map((node) => [node.id, node])), [nodes]);

  const worldView = useMemo(
    () => ({
      left: viewX,
      top: viewY,
      width: boardW > 0 ? boardW / zoom : 0,
      height: boardH > 0 ? boardH / zoom : 0,
    }),
    [viewX, viewY, zoom, boardW, boardH],
  );

  // Kółko myszy czyta stan przez tę zaczepkę, dzięki czemu nasłuch zakładamy
  // raz, a nie przy każdej zmianie przybliżenia.
  const viewRef = useRef({ viewX, viewY, zoom, boardW, boardH });
  viewRef.current = { viewX, viewY, zoom, boardW, boardH };

  /*
    Pomiar planszy. Po wejściu na pełny ekran i po wyjściu z niego środek mapy
    zostaje w miejscu - plansza rośnie albo maleje dookoła tego, na co się
    patrzyło, zamiast odsłaniać wszystko od lewego górnego rogu. Zwykła zmiana
    okna zostawia kadr w spokoju: inaczej samo otwarcie mapy (dociągnięte
    pismo, pasek przewijania) przestawiałoby zapisany widok i budziło zapis.
  */
  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;

    const read = () => {
      const width = box.clientWidth;
      const height = box.clientHeight;
      if (width <= 0 || height <= 0) return;
      const before = boardSize.current;
      boardSize.current = { width, height };
      if (
        before.width > 0 &&
        before.height > 0 &&
        (before.width !== width || before.height !== height) &&
        performance.now() < recentreUntil.current
      ) {
        const current = viewRef.current.zoom;
        setViewX((x) => x + (before.width - width) / (2 * current));
        setViewY((y) => y + (before.height - height) / (2 * current));
      }
      setBoardW((prev) => (prev === width ? prev : width));
      setBoardH((prev) => (prev === height ? prev : height));
    };

    read();
    const observer = new ResizeObserver(read);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const width = bar.offsetWidth;
    const height = bar.offsetHeight;
    if (width !== barBox.width || height !== barBox.height) setBarBox({ width, height });
  });

  /*
    Na telefonie pasek węzła leży na dole planszy całą szerokością - jak
    panel w aplikacji - i potrafi zasłonić węzeł, którego właśnie dotknięto.
    Po zaznaczeniu plansza zjeżdża tak, żeby węzeł wypadł na środku tego, co
    z niej zostało. Gdy widać go w całości, nic się nie rusza.
  */
  useEffect(() => {
    if (!selectedId || !window.matchMedia("(max-width: 600px)").matches) return;
    const node = nodes.find((entry) => entry.id === selectedId);
    const { viewY: top, zoom: current, boardH: screenH } = viewRef.current;
    if (!node || screenH <= 0) return;
    const free = screenH - 132;
    const height = (node.height ?? 64) * current;
    const y = (node.y - top) * current;
    if (free <= height || (y >= 8 && y + height <= free)) return;
    setViewY(node.y - (free - height) / 2 / current);
    // Tylko przy zmianie zaznaczenia - przesuwanie węzła nie ma szarpać planszą.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  // --- Pełny ekran ---

  function enterFullscreen() {
    recentreUntil.current = performance.now() + RECENTRE_MS;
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
          // sama plansza na całe okno.
        });
    }
  }

  const leaveFullscreen = useCallback(() => {
    recentreUntil.current = performance.now() + RECENTRE_MS;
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
        recentreUntil.current = performance.now() + RECENTRE_MS;
        setFullscreen(false);
      }
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  // Pod planszą na cały ekran strona nie może się przewijać.
  useEffect(() => {
    if (!fullscreen) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = before;
    };
  }, [fullscreen]);

  // --- Historia zmian ---

  const remember = useCallback(() => {
    setPast((list) => [...list.slice(-49), { nodes, edges }]);
    setFuture([]);
  }, [nodes, edges]);

  // Zmiany stanu robimy obok siebie, a nie w środku funkcji przekazanej do
  // setState: React w trybie ścisłym woła ją dwa razy i historia dublowałaby
  // się przy każdym cofnięciu.
  function undo() {
    const previous = past.at(-1);
    if (!previous) return;
    setPast((list) => list.slice(0, -1));
    setFuture((ahead) => [{ nodes, edges }, ...ahead].slice(0, 50));
    setNodes(previous.nodes);
    setEdges(previous.edges);
  }

  function redo() {
    const next = future[0];
    if (!next) return;
    setFuture((list) => list.slice(1));
    setPast((back) => [...back.slice(-49), { nodes, edges }]);
    setNodes(next.nodes);
    setEdges(next.edges);
  }

  // --- Zmiany w węzłach ---

  /*
    Zmiany, po których hasło może przestać się mieścić. Węzeł ma `overflow:
    hidden`, więc niezmieszczony napis nie wystaje - po prostu znika, i to bez
    śladu. Dlatego po każdej takiej zmianie węzeł jest domierzany w
    przeglądarce i, jeśli trzeba, ROŚNIE.

    Rośnie, a nie „dopasowuje się": skurczenie pudełka po skasowaniu połowy
    hasła cofałoby ręczne rozciągnięcie przy poprawianiu literówki. Od
    zmniejszania jest uchwyt w rogu.
  */
  function updateNode(id: string, patch: Partial<MindNode>, keep = false) {
    if (!keep) remember();
    const mayOverflow = GROWING.some((field) => field in patch);
    setNodes((list) => {
      let grew = false;
      const updated = list.map((node) => {
        if (node.id !== id) return node;
        const next = { ...node, ...patch };
        if (!mayOverflow) return next;
        const growth = nodeGrowth(next);
        if (growth) grew = true;
        return { ...next, ...(growth ?? {}) };
      });
      // Węzeł, który urósł, odsuwa sąsiadów, na których najechał.
      return grew ? makeRoom(updated, [id]) : updated;
    });
  }

  /** Zmiana w trwającym pisaniu albo wybieraniu barwy - jeden krok historii. */
  function continueEdit(id: string, patch: Partial<MindNode>) {
    updateNode(id, patch, continuing.current);
    continuing.current = true;
  }

  const endContinuing = () => {
    continuing.current = false;
  };

  /** Ta sama zmiana w trakcie ciągnięcia - bez zapisu do historii co klatkę. */
  function nudgeNode(id: string, patch: Partial<MindNode>) {
    setNodes((list) => list.map((node) => (node.id === id ? { ...node, ...patch } : node)));
  }

  function select(id: string | null) {
    setSelectedId(id);
    setSelectedEdge(null);
    if (id === null || id !== editingId) setEditingId(null);
  }

  function addNodeAt(x: number, y: number) {
    remember();
    const node = createMindNode({ x: Math.round(x), y: Math.round(y), text: words.newNodeText });
    setNodes((list) => [...list, node]);
    setSelectedId(node.id);
    setSelectedEdge(null);
    setEditingId(node.id);
  }

  /** Nowy węzeł w wyglądzie rodzica - jak addChild w aplikacji. */
  function styledLike(parent: MindNode, x: number, y: number): MindNode {
    return createMindNode({
      x: Math.round(x),
      y: Math.round(y),
      colorId: parent.colorId,
      customColor: parent.customColor,
      shape: parent.shape,
      font: parent.font,
      fontSize: parent.fontSize,
      align: parent.align,
      text: "",
    });
  }

  function addChild() {
    if (!selected) return;
    remember();
    const siblings = edges.filter((edge) => edge.fromId === selected.id).length;
    const child = styledLike(
      selected,
      selected.x + (selected.width ?? 160) + GAP_X,
      selected.y + siblings * ((selected.height ?? 64) + GAP_Y),
    );
    setNodes((list) => [...list, child]);
    setEdges((list) => [...list, createMindEdge(selected.id, child.id)]);
    setSelectedId(child.id);
    setEditingId(child.id);
  }

  function addSibling() {
    if (!selected) return;
    const parent = edges.find((edge) => edge.toId === selected.id)?.fromId;
    remember();
    const twin = styledLike(selected, selected.x, selected.y + (selected.height ?? 64) + GAP_Y);
    setNodes((list) => [...list, twin]);
    if (parent) setEdges((list) => [...list, createMindEdge(parent, twin.id)]);
    setSelectedId(twin.id);
    setEditingId(twin.id);
  }

  function deleteSelected() {
    if (!selectedId) return;
    remember();
    setNodes((list) => list.filter((node) => node.id !== selectedId));
    setEdges((list) =>
      list.filter((edge) => edge.fromId !== selectedId && edge.toId !== selectedId),
    );
    if (connectFrom === selectedId) stopConnecting();
    setSelectedId(null);
    setEditingId(null);
  }

  // --- Linie ---

  function connect(fromId: string, toId: string) {
    const exists = edges.some(
      (edge) =>
        (edge.fromId === fromId && edge.toId === toId) ||
        (edge.fromId === toId && edge.toId === fromId),
    );
    if (exists) return;
    remember();
    setEdges((list) => [...list, createMindEdge(fromId, toId)]);
  }

  function disconnect(edgeId: string) {
    remember();
    setEdges((list) => list.filter((edge) => edge.id !== edgeId));
    if (selectedEdge === edgeId) setSelectedEdge(null);
  }

  function toggleConnecting() {
    if (connecting) {
      stopConnecting();
      return;
    }
    if (!selectedId) return;
    setConnecting(true);
    setConnectFrom(selectedId);
    setEditingId(null);
  }

  function stopConnecting() {
    setConnecting(false);
    setConnectFrom(null);
  }

  /*
    Puszczenie linii ciągniętej od węzła: na innym węźle łączy, na pustym
    miejscu (dość daleko od źródła) stawia tam nowy węzeł w wyglądzie
    źródła, z punktem puszczenia w jego środku - jak w aplikacji.
  */
  function finishDragLine(line: DragLine) {
    setDragLine(null);
    if (line.targetId) {
      connect(line.fromId, line.targetId);
      return;
    }
    const from = byId.get(line.fromId);
    if (!from || !draggedFarEnough(from, line.x, line.y)) return;
    remember();
    const width = from.width ?? 160;
    const height = from.height ?? 64;
    const child = { ...styledLike(from, line.x - width / 2, line.y - height / 2), width, height };
    setNodes((list) => [...list, child]);
    setEdges((list) => [...list, createMindEdge(from.id, child.id)]);
    setSelectedId(child.id);
    setEditingId(child.id);
  }

  // --- Gałęzie i zwijanie ---

  const childCount = useMemo(() => {
    const count = new Map<string, number>();
    for (const edge of edges) count.set(edge.fromId, (count.get(edge.fromId) ?? 0) + 1);
    return count;
  }, [edges]);

  /** Węzły, do których prowadzi jakaś linia - reszta to tematy główne. */
  const hasParent = useMemo(() => new Set(edges.map((edge) => edge.toId)), [edges]);
  const visible = useMemo(() => visibleMindNodes(nodes, edges), [nodes, edges]);
  const visibleNodes = useMemo(
    () => nodes.filter((node) => visible.has(node.id)),
    [nodes, visible],
  );
  const visibleEdges = edges.filter(
    (edge) => visible.has(edge.fromId) && visible.has(edge.toId),
  );

  /*
    Rozkłada mapę promieniście: temat główny w środku, gałęzie dookoła.

    Układ liczy `lib/mindmap-layout.ts` - ten sam, którego używa KajetAI po
    swoich zmianach. Przy okazji każdy węzeł jest domierzany: „Rozmieść" to
    naturalny moment na naprawienie pudełek, w których hasło nie mieściło się
    od dawna - na przykład takich narysowanych na tablecie.
  */
  function arrange() {
    remember();
    setNodes((list) =>
      arrangeMindMap(
        list.map((node) => ({ ...node, ...(nodeGrowth(node) ?? {}) })),
        edges,
      ),
    );
  }

  /** Ustawia widok tak, żeby cała mapa zmieściła się na ekranie. */
  const fitToView = useCallback(() => {
    if (visibleNodes.length === 0) return;
    const { boardW: screenW, boardH: screenH } = viewRef.current;
    if (screenW <= 0 || screenH <= 0) return;
    let left = Infinity;
    let top = Infinity;
    let right = -Infinity;
    let bottom = -Infinity;
    for (const node of visibleNodes) {
      left = Math.min(left, node.x);
      top = Math.min(top, node.y);
      right = Math.max(right, node.x + (node.width ?? 160));
      bottom = Math.max(bottom, node.y + (node.height ?? 64));
    }
    const pad = 40;
    const width = right - left + pad * 2;
    const height = bottom - top + pad * 2;
    const next = clamp(Math.min(screenW / width, screenH / height), MIN_ZOOM, MAX_ZOOM);
    setZoom(next);
    setViewX(left - pad - (screenW / next - width) / 2);
    setViewY(top - pad - (screenH / next - height) / 2);
  }, [visibleNodes]);

  /*
    Mapa zapisuje razem z węzłami położenie kadru (viewX, viewY, zoom). Kadr
    dobrany na tablecie nie musi jednak pasować do okna na komputerze - płótno
    ma tu inny rozmiar i inne proporcje - więc mapa potrafiła otworzyć się na
    pustym miejscu: na tablecie węzły widać, na WWW pusta plansza.

    Przy otwarciu sprawdzamy więc, czy w kadrze w ogóle coś stoi. Jeśli nie,
    pokazujemy całość - to samo, co robi przycisk „Dopasuj do okna". Kadr
    zapisany sensownie zostaje nietknięty.
  */
  const framed = useRef(false);
  const refit = useRef(false);
  useEffect(() => {
    if (framed.current) return;
    // Dopiero po pierwszym pomiarze planszy - inaczej kadr liczyłby się do
    // pustego prostokąta i dopasowanie trafiałoby w nic.
    if (worldView.width <= 0 || worldView.height <= 0) return;
    framed.current = true;
    if (visibleNodes.length === 0) return;
    const inFrame = (node: MindNode) =>
      node.x < worldView.left + worldView.width &&
      node.x + (node.width ?? 160) > worldView.left &&
      node.y < worldView.top + worldView.height &&
      node.y + (node.height ?? 64) > worldView.top;
    // Na telefonie plansza jest wąska, a kadr zapisany na tablecie pokazywał
    // ledwie brzeg mapy - tam od razu widać całość.
    const phone = window.matchMedia("(max-width: 600px)").matches;
    if (phone ? !visibleNodes.every(inFrame) : !visibleNodes.some(inFrame)) {
      refit.current = true;
      fitToView();
    }
  }, [visibleNodes, worldView, fitToView]);

  // Samo dopasowanie kadru przy otwarciu to nie jest zmiana w mapie, więc nie
  // ma po co budzić autozapisu - inaczej każde zajrzenie na mapę podbijałoby
  // jej wersję na serwerze.
  useEffect(() => {
    if (!refit.current) return;
    refit.current = false;
    markSent();
  }, [payload, markSent]);

  // --- Przybliżanie ---

  const zoomAt = useCallback((factor: number, relX = 0.5, relY = 0.5, absolute?: number) => {
    const { viewX: vx, viewY: vy, zoom: current, boardW: screenW, boardH: screenH } =
      viewRef.current;
    if (screenW <= 0 || screenH <= 0) return;
    const next = clamp(absolute ?? current * factor, MIN_ZOOM, MAX_ZOOM);
    if (next === current) return;
    const worldX = vx + relX * (screenW / current);
    const worldY = vy + relY * (screenH / current);
    setZoom(next);
    setViewX(worldX - relX * (screenW / next));
    setViewY(worldY - relY * (screenH / next));
  }, []);

  /*
    Kółko myszy i gładzik. React wiesza `onWheel` biernie, więc
    `preventDefault()` z niego nic nie daje - nasłuch zakładamy wprost, z
    passive: false.

    Jak na tablicy (i w notatce odręcznej): kółko przesuwa planszę, z Shiftem
    w bok, gładzik dwoma palcami w każdą stronę, a Ctrl (albo Cmd) + kółko
    i szczypanie gładzika przybliża w miejscu kursora. Nad panelem węzła
    kółko przewija panel.
  */
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;

    const onWheel = (event: WheelEvent) => {
      const overlay = (event.target as Element | null)?.closest?.("[data-mm-overlay]");
      if (event.ctrlKey || event.metaKey) {
        event.preventDefault();
        if (overlay) return;
        const target = svgRef.current ?? box;
        const rect = target.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const step = Math.exp(-clamp(event.deltaY, -50, 50) / 250);
        zoomAt(
          step,
          (event.clientX - rect.left) / rect.width,
          (event.clientY - rect.top) / rect.height,
        );
        return;
      }
      if (overlay) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? box.clientHeight : 1;
      let dx = event.deltaX * unit;
      let dy = event.deltaY * unit;
      if (event.shiftKey && dx === 0) {
        dx = dy;
        dy = 0;
      }
      const { zoom: current } = viewRef.current;
      setViewX((x) => x + dx / current);
      setViewY((y) => y + dy / current);
    };

    box.addEventListener("wheel", onWheel, { passive: false });
    return () => box.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  // --- Wskaźnik na planszy ---

  const clientToSvg = useCallback((clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const point = svg.createSVGPoint();
    point.x = clientX;
    point.y = clientY;
    const matrix = svg.getScreenCTM();
    if (!matrix) return { x: 0, y: 0 };
    const local = point.matrixTransform(matrix.inverse());
    return { x: local.x, y: local.y };
  }, []);

  function beginPan(event: React.PointerEvent, tap: boolean) {
    pan.current = {
      pointer: event.pointerId,
      sx: event.clientX,
      sy: event.clientY,
      vx: viewX,
      vy: viewY,
      moved: false,
      tap,
    };
    svgRef.current?.setPointerCapture?.(event.pointerId);
  }

  function onNodePointerDown(event: React.PointerEvent, id: string) {
    event.stopPropagation();
    if (editingId === id) return;

    if (event.ctrlKey || event.metaKey || event.button === 1) {
      event.preventDefault();
      beginPan(event, false);
      return;
    }
    if (event.button !== 0) return;

    if (connecting) {
      const from = connectFrom ?? selectedId;
      if (from && from !== id) {
        connect(from, id);
        return;
      }
    }

    select(id);
    const point = clientToSvg(event.clientX, event.clientY);
    const node = byId.get(id);
    if (!node) return;
    drag.current = { id, ox: point.x - node.x, oy: point.y - node.y, moved: false };
    (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
  }

  function onResizePointerDown(event: React.PointerEvent, id: string) {
    event.stopPropagation();
    if (event.button !== 0) return;
    const point = clientToSvg(event.clientX, event.clientY);
    const node = byId.get(id);
    if (!node) return;
    resize.current = {
      id,
      ox: point.x - (node.x + (node.width ?? 160)),
      oy: point.y - (node.y + (node.height ?? 64)),
      moved: false,
    };
    (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
  }

  function onConnectPointerDown(event: React.PointerEvent, id: string) {
    event.stopPropagation();
    if (event.button !== 0) return;
    const node = byId.get(id);
    if (!node) return;
    setEditingId(null);
    setDragLine({
      fromId: id,
      x: node.x + (node.width ?? 160),
      y: node.y + (node.height ?? 64) / 2,
      targetId: null,
    });
    (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
  }

  function onBackgroundPointerDown(event: React.PointerEvent) {
    if (event.button !== 0 && event.button !== 1) return;
    if (event.button === 1) event.preventDefault();
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    // Drugi palec na tle: zamiast przesuwania - szczypanie.
    if (pointers.current.size === 2) {
      const svg = svgRef.current;
      const [a, b] = [...pointers.current.values()];
      const rect = svg?.getBoundingClientRect();
      if (svg && rect) {
        const midX = (a.x + b.x) / 2 - rect.left;
        const midY = (a.y + b.y) / 2 - rect.top;
        pinch.current = {
          distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
          zoom,
          worldX: viewX + midX / zoom,
          worldY: viewY + midY / zoom,
        };
        svg.setPointerCapture?.(event.pointerId);
      }
      pan.current = null;
      return;
    }
    beginPan(event, event.button === 0 && !event.ctrlKey && !event.metaKey);
  }

  function onPointerMove(event: React.PointerEvent) {
    if (pointers.current.has(event.pointerId)) {
      pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    }

    if (pinch.current && pointers.current.size >= 2) {
      const svg = svgRef.current;
      const rect = svg?.getBoundingClientRect();
      if (!rect) return;
      const [a, b] = [...pointers.current.values()];
      const start = pinch.current;
      const next = clamp(
        (start.zoom * Math.hypot(a.x - b.x, a.y - b.y)) / start.distance,
        MIN_ZOOM,
        MAX_ZOOM,
      );
      const midX = (a.x + b.x) / 2 - rect.left;
      const midY = (a.y + b.y) / 2 - rect.top;
      setZoom(next);
      setViewX(start.worldX - midX / next);
      setViewY(start.worldY - midY / next);
      return;
    }

    if (dragLine) {
      const point = clientToSvg(event.clientX, event.clientY);
      setDragLine({
        ...dragLine,
        x: point.x,
        y: point.y,
        targetId: nodeNear(visibleNodes, point.x, point.y, dragLine.fromId),
      });
      return;
    }

    const held = pan.current;
    if (held && held.pointer === event.pointerId) {
      const dx = event.clientX - held.sx;
      const dy = event.clientY - held.sy;
      if (!held.moved) {
        if (Math.hypot(dx, dy) < PAN_SLOP) return;
        held.moved = true;
        setPanning(true);
      }
      setViewX(held.vx - dx / zoom);
      setViewY(held.vy - dy / zoom);
      return;
    }

    if (resize.current) {
      const point = clientToSvg(event.clientX, event.clientY);
      const current = resize.current;
      const node = byId.get(current.id);
      if (!node) return;
      if (!current.moved) {
        current.moved = true;
        setMoving(true);
        remember();
      }
      nudgeNode(current.id, {
        width: Math.max(MIN_W, Math.round(point.x - current.ox - node.x)),
        height: Math.max(MIN_H, Math.round(point.y - current.oy - node.y)),
      });
      return;
    }

    const held2 = drag.current;
    if (!held2) return;
    const point = clientToSvg(event.clientX, event.clientY);
    const x = Math.round(point.x - held2.ox);
    const y = Math.round(point.y - held2.oy);
    if (!held2.moved) {
      const node = byId.get(held2.id);
      if (node && Math.abs(node.x - x) < 2 && Math.abs(node.y - y) < 2) return;
      held2.moved = true;
      setMoving(true);
      // Do historii dopiero prawdziwe przesunięcie - samo kliknięcie w węzeł
      // nie zostawia pustego kroku do cofania.
      remember();
    }
    nudgeNode(held2.id, { x, y });
  }

  function endGestures(event: React.PointerEvent, finish: boolean) {
    pointers.current.delete(event.pointerId);
    if (pinch.current) {
      if (pointers.current.size < 2) pinch.current = null;
      pan.current = null;
      setPanning(false);
      return;
    }
    if (dragLine) {
      if (finish) finishDragLine(dragLine);
      else setDragLine(null);
    }
    const held = pan.current;
    if (held && held.pointer === event.pointerId) {
      if (finish && !held.moved && held.tap) {
        // Kliknięcie w puste miejsce odznacza węzeł i linię.
        select(null);
      }
      pan.current = null;
      setPanning(false);
    }
    drag.current = null;
    resize.current = null;
    setMoving(false);
  }

  // --- Klawiatura ---

  useEffect(() => {
    if (editingId && editingRef.current) {
      editingRef.current.focus();
      editingRef.current.select();
    }
  }, [editingId]);

  /** Esc cofa się o jeden krok: linia, łączenie, zaznaczenie, pełny ekran. */
  function escape(): boolean {
    if (dragLine) {
      setDragLine(null);
      return true;
    }
    if (connecting) {
      stopConnecting();
      return true;
    }
    if (selectedEdge) {
      setSelectedEdge(null);
      return true;
    }
    if (selectedId) {
      select(null);
      return true;
    }
    if (fullscreen) {
      leaveFullscreen();
      return true;
    }
    return false;
  }

  function onCanvasKeyDown(event: React.KeyboardEvent) {
    if (editingId) return;
    if (event.key === "Escape") {
      if (escape()) event.preventDefault();
      return;
    }
    if (event.key === "Tab") {
      if (!selected) return;
      event.preventDefault();
      addChild();
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      if (selected) setEditingId(selected.id);
      return;
    }
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      if (selectedEdge) disconnect(selectedEdge);
      else deleteSelected();
      return;
    }
    const key = event.key.toLowerCase();
    if ((event.ctrlKey || event.metaKey) && key === "z") {
      event.preventDefault();
      if (event.shiftKey) redo();
      else undo();
      return;
    }
    if ((event.ctrlKey || event.metaKey) && key === "y") {
      event.preventDefault();
      redo();
    }
  }

  // Na pełnym ekranie Esc działa także wtedy, gdy skupienie jest na przycisku
  // paska, a nie na planszy. Pola do pisania i okienko podpisu mają swoje Esc.
  const onWindowKey = useRef<(event: KeyboardEvent) => void>(() => {});
  onWindowKey.current = (event: KeyboardEvent) => {
    if (!fullscreen || inkFor || event.key !== "Escape" || event.defaultPrevented) return;
    if (typingTarget(event.target)) return;
    if (escape()) event.preventDefault();
  };
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onWindowKey.current(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  // --- Wygląd ---

  const px = 1 / zoom;
  /*
    Siatka kropek jak na tablicy: przesuwa się i skaluje razem z mapą, więc
    widać, że plansza jedzie. Odstęp skacze o połowę albo dwa razy, żeby na
    ekranie zostawał między 16 a 40 pikseli - przy oddaleniu kropki nie
    zlewają się w szarą plamę.
  */
  let gridStep = 24;
  while (gridStep * zoom < 16) gridStep *= 2;
  while (gridStep * zoom > 40) gridStep /= 2;
  const fonts = nodeFonts(words);
  const nodeName = (node: MindNode | undefined) =>
    node?.text?.trim() ? node.text.trim() : words.nodeWithoutName;

  const connections = selected
    ? edges.flatMap((edge) => {
        const other =
          edge.fromId === selected.id
            ? byId.get(edge.toId)
            : edge.toId === selected.id
              ? byId.get(edge.fromId)
              : undefined;
        return other ? [{ edge, other }] : [];
      })
    : [];

  const aligns = [
    ["left", "format_align_left", words.alignLeft],
    ["center", "format_align_center", words.alignCentre],
    ["right", "format_align_right", words.alignRight],
  ] as const;
  const alignIcon = (aligns.find(([value]) => value === (selected?.align ?? "center")) ?? aligns[1])[1];

  /*
    Pasek węzła stoi nad węzłem, na środku jego szerokości. Gdy nad węzłem
    nie ma miejsca (węzeł przy górnej krawędzi planszy), schodzi pod niego.
    Nigdy nie wychodzi poza planszę.
  */
  let barPlace: React.CSSProperties = {};
  // Pasek w dolnej połowie planszy otwiera menu w górę - inaczej wyszłyby
  // pod krawędź ekranu (na telefonie pasek leży na samym dole zawsze).
  let barLow = false;
  if (selected) {
    const width = (selected.width ?? 160) * zoom;
    const height = (selected.height ?? 64) * zoom;
    const left = (selected.x - viewX) * zoom;
    const top = (selected.y - viewY) * zoom;
    const gap = 14;
    let y = top - gap - barBox.height;
    if (y < 8) y = top + height + gap + ((childCount.get(selected.id) ?? 0) > 0 ? 22 : 0);
    barPlace = {
      left: clamp(left + width / 2 - barBox.width / 2, 8, Math.max(8, boardW - barBox.width - 8)),
      top: clamp(y, 8, Math.max(8, boardH - barBox.height - 8)),
    };
    barLow = (barPlace.top as number) > boardH / 2;
  }

  const pickedEdge = selectedEdge ? edges.find((edge) => edge.id === selectedEdge) : undefined;
  const banner = dragLine
    ? dragLine.targetId
      ? words.releaseToConnect
      : words.releaseOnEmpty
    : connecting
      ? words.connectHint
      : null;

  const titleField = (
    <input
      id="title"
      name="title"
      type="text"
      value={noteTitle}
      onChange={(event) => setNoteTitle(event.target.value)}
      maxLength={TITLE_LIMIT}
      placeholder={words.untitled}
      aria-label={fullscreen ? words.noteTitle : undefined}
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

  const inkNode = inkFor ? byId.get(inkFor) : undefined;

  return (
    <form
      ref={formRef}
      onSubmit={(event) => {
        event.preventDefault();
        saveNow();
      }}
      className={`sheet mm-editor${fullscreen ? " mm-fullscreen" : ""}`}
    >
      {saved.noteId ? <input type="hidden" name="noteId" value={saved.noteId} /> : null}
      {saved.version != null ? (
        <input type="hidden" name="baseVersion" value={String(baseVersion)} />
      ) : null}
      <input type="hidden" name="liveClient" value={live.clientId} />
      <BackField />
      <input type="hidden" name="mindMapJson" value={payload} />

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
        Jeden pasek, jak w notatce tekstowej: dokładanie węzłów, łączenie,
        podpis, cofanie i układ. Wygląd węzła jest w panelu na planszy (tak
        jak na tablecie), a przybliżenie i pełny ekran w rogu planszy.
      */}
      <div className="editor-toolbar mm-toolbar" role="toolbar" aria-label={words.mindMapToolbar}>
        <span className="toolbar-group">
          <button
            type="button"
            className="compact"
            onClick={() => addNodeAt(viewX + worldView.width / 3, viewY + worldView.height / 3)}
            title={words.nodeWord}
            aria-label={words.nodeWord}
          >
            <Icon name="add_box" size={18} />
            <span className="text-bar-long">{words.nodeWord}</span>
          </button>
          <button
            type="button"
            className="compact"
            disabled={!selected}
            onClick={addChild}
            title={`${words.childWord} (Tab)`}
            aria-label={words.childWord}
          >
            <Icon name="subdirectory_arrow_right" size={18} />
            <span className="text-bar-long">{words.childWord}</span>
          </button>
          <button
            type="button"
            className="compact"
            disabled={!selected}
            onClick={addSibling}
            title={words.besideWord}
            aria-label={words.besideWord}
          >
            <Icon name="add" size={18} />
            <span className="text-bar-long">{words.besideWord}</span>
          </button>
        </span>

        <span className="toolbar-sep" />

        <span className="toolbar-group">
          <button
            type="button"
            className={`compact${connecting ? " on" : ""}`}
            disabled={!selected && !connecting}
            aria-pressed={connecting}
            onClick={toggleConnecting}
            title={connecting ? words.connectFinish : words.connectWord}
            aria-label={connecting ? words.connectFinish : words.connectWord}
          >
            <Icon name="linear_scale" size={18} />
            <span className="text-bar-long">
              {connecting ? words.connectFinish : words.connectWord}
            </span>
          </button>
          <button
            type="button"
            className="compact"
            disabled={!selected}
            onClick={() => selected && setInkFor(selected.id)}
            title={words.inkLabelTitle}
            aria-label={words.inkLabelTitle}
          >
            <Icon name="draw" size={18} />
            <span className="text-bar-long">{words.inkLabelWord}</span>
          </button>
        </span>

        <span className="toolbar-sep" />

        <span className="toolbar-group">
          <button
            type="button"
            className="compact icon-only"
            onClick={undo}
            disabled={past.length === 0}
            title={`${words.undoWord} (Ctrl Z)`}
            aria-label={words.undoWord}
          >
            <Icon name="undo" />
          </button>
          <button
            type="button"
            className="compact icon-only"
            onClick={redo}
            disabled={future.length === 0}
            title={`${words.redoWord} (Ctrl Y)`}
            aria-label={words.redoWord}
          >
            <Icon name="redo" />
          </button>
        </span>

        <span className="toolbar-sep" />

        <button
          type="button"
          className="compact"
          onClick={arrange}
          title={words.arrangeWord}
          aria-label={words.arrangeWord}
        >
          <Icon name="schema" size={18} />
          <span className="text-bar-long">{words.arrangeWord}</span>
        </button>
      </div>

      <div
        ref={boxRef}
        className={`mm-board${panning ? " mm-panning" : ""}${connecting ? " mm-connecting" : ""}`}
      >
        <svg
          ref={svgRef}
          width="100%"
          height="100%"
          viewBox={
            worldView.width > 0 && worldView.height > 0
              ? `${worldView.left} ${worldView.top} ${worldView.width} ${worldView.height}`
              : undefined
          }
          preserveAspectRatio="none"
          role="application"
          aria-label={words.mindMapCanvas}
          tabIndex={0}
          onKeyDown={onCanvasKeyDown}
          className="mm-canvas"
          onPointerDown={onBackgroundPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={(event) => endGestures(event, true)}
          onPointerCancel={(event) => endGestures(event, false)}
          onDoubleClick={(event) => {
            if (event.ctrlKey || event.metaKey) return;
            const point = clientToSvg(event.clientX, event.clientY);
            addNodeAt(point.x - 80, point.y - 32);
          }}
        >
          <defs>
            <pattern id={gridId} patternUnits="userSpaceOnUse" width={gridStep} height={gridStep}>
              <circle cx={gridStep / 2} cy={gridStep / 2} r={1.1 * px} className="mm-grid-dot" />
            </pattern>
          </defs>
          <rect
            x={worldView.left}
            y={worldView.top}
            width={worldView.width}
            height={worldView.height}
            fill={`url(#${gridId})`}
          />

          {visibleEdges.map((edge) => {
            const from = byId.get(edge.fromId);
            const to = byId.get(edge.toId);
            if (!from || !to) return null;
            const fromX = from.x + (from.width ?? 160) / 2;
            const fromY = from.y + (from.height ?? 64) / 2;
            const toX = to.x + (to.width ?? 160) / 2;
            const toY = to.y + (to.height ?? 64) / 2;
            // Łagodny łuk czyta się lepiej niż prosta, gdy linii jest dużo.
            const midX = (fromX + toX) / 2;
            const d = `M ${fromX} ${fromY} C ${midX} ${fromY}, ${midX} ${toY}, ${toX} ${toY}`;
            const picked = edge.id === selectedEdge;
            return (
              // Linia w barwie gałęzi, do której prowadzi - jak w aplikacji.
              <g key={edge.id} className="mm-tinted" style={mindNodeTint(to)}>
                <path
                  d={d}
                  fill="none"
                  stroke={picked ? "var(--accent)" : "var(--node)"}
                  strokeWidth={picked ? 4 : 2}
                  strokeOpacity={picked ? 1 : 0.55}
                  strokeLinecap="round"
                />
                <path
                  d={d}
                  fill="none"
                  stroke="transparent"
                  strokeWidth={14 * px}
                  className="mm-edge-hit"
                  data-edge={edge.id}
                  onDoubleClick={(event) => event.stopPropagation()}
                  onPointerDown={(event) => {
                    if (event.button !== 0 || connecting) return;
                    event.stopPropagation();
                    setSelectedEdge(edge.id);
                    setSelectedId(null);
                    setEditingId(null);
                  }}
                >
                  <title>{`${nodeName(from)} – ${nodeName(to)}`}</title>
                </path>
              </g>
            );
          })}

          {visibleNodes.map((node) => {
            const width = node.width ?? 160;
            const height = node.height ?? 64;
            const align = cssAlign(node.align);
            const active = node.id === selectedId || node.id === connectFrom;
            const target = node.id === dragLine?.targetId;
            const editing = node.id === editingId;
            const kids = childCount.get(node.id) ?? 0;
            const hasInk = (node.ink?.length ?? 0) > 0;
            // Temat główny (bez linii prowadzącej do niego) ma mocniejszą
            // ramkę i wyraźniejsze tło - mapa ma od razu widoczny środek.
            const frame = {
              className: `mm-frame${hasParent.has(node.id) ? "" : " mm-root"}${target ? " mm-target" : ""}`,
              vectorEffect: "non-scaling-stroke" as const,
            };

            return (
              <g
                key={node.id}
                className={`mm-node mm-tinted${active ? " mm-selected" : ""}`}
                data-node={node.id}
                style={mindNodeTint(node)}
                onPointerDown={(event) => onNodePointerDown(event, node.id)}
                onDoubleClick={(event) => {
                  event.stopPropagation();
                  select(node.id);
                  setEditingId(node.id);
                }}
              >
                {node.shape === "oval" ? (
                  <ellipse
                    cx={node.x + width / 2}
                    cy={node.y + height / 2}
                    rx={width / 2}
                    ry={height / 2}
                    {...frame}
                  />
                ) : (
                  <rect x={node.x} y={node.y} width={width} height={height} rx="4" {...frame} />
                )}

                <foreignObject
                  x={node.x}
                  y={node.y}
                  width={width}
                  height={height}
                  overflow="hidden"
                >
                  {/*
                    Wysokość wiersza 1.3 (bez jednostki) - ten sam mnożnik co
                    na tablecie. viewBox skaluje całe foreignObject, więc 1.3
                    trzyma pionowy środek przy każdym przybliżeniu. overflow
                    ucina hasło na krawędzi węzła.
                  */}
                  <div
                    style={{
                      width: `${width}px`,
                      height: `${height}px`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent:
                        align === "center"
                          ? "center"
                          : align === "right"
                            ? "flex-end"
                            : "flex-start",
                      padding: "6px 10px",
                      boxSizing: "border-box",
                      fontFamily: cssFont(node.font),
                      fontSize: `${node.fontSize ?? 15}px`,
                      lineHeight: 1.3,
                      fontWeight: node.bold ? 600 : 400,
                      fontStyle: node.italic ? "italic" : "normal",
                      color: node.textColor ? displayInkColor(node.textColor) : "var(--text)",
                      textAlign: align,
                      overflow: "hidden",
                      pointerEvents: editing ? "auto" : "none",
                      userSelect: editing ? "text" : "none",
                      whiteSpace: "pre-wrap",
                      wordBreak: "break-word",
                    }}
                  >
                    {editing ? (
                      <textarea
                        ref={editingRef}
                        value={node.text ?? ""}
                        maxLength={500}
                        aria-label={words.nodeTextLabel}
                        onChange={(event) => continueEdit(node.id, { text: event.target.value })}
                        onPointerDown={(event) => event.stopPropagation()}
                        onBlur={() => {
                          endContinuing();
                          setEditingId(null);
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "Escape" || (event.key === "Enter" && !event.shiftKey)) {
                            event.preventDefault();
                            setEditingId(null);
                            svgRef.current?.focus({ preventScroll: true });
                          }
                        }}
                        style={{
                          width: "100%",
                          height: "100%",
                          padding: 0,
                          margin: 0,
                          border: "none",
                          outline: "none",
                          resize: "none",
                          background: "transparent",
                          font: "inherit",
                          lineHeight: "inherit",
                          color: "inherit",
                          textAlign: align,
                          overflow: "hidden",
                        }}
                      />
                    ) : node.text ? (
                      node.text
                    ) : hasInk ? null : (
                      <span className="mm-placeholder">{words.nodePlaceholder}</span>
                    )}
                  </div>
                </foreignObject>

                {/* Podpis rysikiem - w układzie węzła, barwą węzła, jak na tablecie. */}
                {hasInk ? (
                  <g transform={`translate(${node.x} ${node.y})`} className="mm-ink">
                    {node.ink!.map((stroke) => (
                      <path key={stroke.id} d={inkLabelPath(stroke)} />
                    ))}
                  </g>
                ) : null}

                {/* Przełącznik gałęzi pod węzłem, z liczbą schowanych węzłów. */}
                {kids > 0 ? (
                  <BranchToggle
                    node={node}
                    px={px}
                    zoom={zoom}
                    hidden={node.collapsed ? hiddenDescendants(edges, node.id) : 0}
                    label={node.collapsed ? words.expandBranch : words.collapseBranch}
                    onToggle={() => updateNode(node.id, { collapsed: !node.collapsed })}
                  />
                ) : null}
              </g>
            );
          })}

          {/* Węzeł, od którego się łączy: przerywana ramka. */}
          {connecting && connectFrom && visible.has(connectFrom) && byId.get(connectFrom) ? (
            <SelectionFrame node={byId.get(connectFrom)!} px={px} dashed />
          ) : null}

          {/* Ramka i uchwyty zaznaczonego węzła leżą nad wszystkimi węzłami. */}
          {selected && visible.has(selected.id) && !dragLine && !connecting ? (
            <NodeHandles
              node={selected}
              px={px}
              zoom={zoom}
              connectLabel={words.dragToConnect}
              resizeLabel={words.dragToResize}
              onConnect={(event) => onConnectPointerDown(event, selected.id)}
              onResize={(event) => onResizePointerDown(event, selected.id)}
            />
          ) : null}

          {/* Linia ciągnięta od węzła. Przerywana, bo jeszcze jej nie ma w mapie. */}
          {dragLine
            ? (() => {
                const from = byId.get(dragLine.fromId);
                if (!from) return null;
                return (
                  <line
                    x1={from.x + (from.width ?? 160)}
                    y1={from.y + (from.height ?? 64) / 2}
                    x2={dragLine.x}
                    y2={dragLine.y}
                    className="mm-drag-line"
                    strokeWidth={2.5}
                    strokeDasharray="12 9"
                  />
                );
              })()
            : null}
        </svg>

        {/* --- Nakładki na planszy, jak na tablecie --- */}

        {nodes.length === 0 ? (
          <div className="mm-empty">
            <p className="mm-empty-title">{words.emptyMap}</p>
            <p className="small">{words.emptyMapAbout}</p>
          </div>
        ) : null}

        <span className="mm-tally small" aria-live="polite">
          {mapTally(words, nodes.length, edges.length)}
        </span>

        {banner ? (
          <p className="mm-banner" role="status">
            {banner}
          </p>
        ) : null}

        {pickedEdge ? (
          <div className="mm-edge-bar" data-mm-overlay="" role="group" aria-label={words.connectionsLabel}>
            <span className="mm-edge-names">
              {nodeName(byId.get(pickedEdge.fromId))} – {nodeName(byId.get(pickedEdge.toId))}
            </span>
            <button type="button" className="compact" onClick={() => disconnect(pickedEdge.id)}>
              {words.disconnectWord}
            </button>
            <button
              type="button"
              className="compact icon-only"
              onClick={() => setSelectedEdge(null)}
              title={words.keepConnection}
              aria-label={words.keepConnection}
            >
              <Icon name="close" />
            </button>
          </div>
        ) : null}

        {/*
          Pasek wybranego węzła - mały, tuż nad węzłem, jak w Whiteboardzie
          i Canvie. Na wierzchu to, po co sięga się co chwilę (barwa, pismo,
          pogrubienie, kształt, podpis), a rzadsze rzeczy w menu. Na
          telefonie leży na dole planszy, całą szerokością.
        */}
        {selected && visible.has(selected.id) && !connecting && !moving && !dragLine ? (
          <div
            ref={barRef}
            className={`mm-nodebar mm-tinted${barLow ? " mm-nodebar-low" : ""}`}
            data-mm-overlay=""
            role="toolbar"
            aria-label={words.selectedNode}
            style={{ ...mindNodeTint(selected), ...barPlace }}
            onMouseDown={(event) => {
              // Kursor zostaje w haśle, które się właśnie pisze - pogrubienie
              // czy barwa nie kończą pisania.
              const target = event.target as HTMLElement;
              if (!target.closest("input, select, textarea, label")) event.preventDefault();
            }}
          >
            <button
              type="button"
              className={`compact icon-only${editingId === selected.id ? " on" : ""}`}
              onClick={() => setEditingId(selected.id)}
              title={`${words.editNodeText} (Enter)`}
              aria-label={words.editNodeText}
            >
              <Icon name="edit" />
            </button>
            <ToolbarMenu
              label={words.nodeColourLabel}
              swatch="var(--node)"
              keepCaret
              panelClassName="mm-colour-panel"
            >
              <MenuHeading>{words.nodeColourLabel}</MenuHeading>
              {/* Ta sama dwunastka co foldery i paleta węzła w aplikacji. */}
              <div className="mm-swatches" role="group" aria-label={words.nodeColourLabel}>
                {FOLDER_COLOURS.map((entry) => {
                  const on = usesPaletteColour(selected, entry.id);
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      className={`ink-swatch mm-tinted${on ? " active" : ""}`}
                      title={lookLabel(entry, english)}
                      aria-label={`${words.colourWord}: ${lookLabel(entry, english)}`}
                      aria-pressed={on}
                      onClick={() => updateNode(selected.id, { colorId: entry.id, customColor: 0 })}
                      style={{ ...folderTint(entry.id), background: "var(--node)" }}
                    />
                  );
                })}
                <input
                  type="color"
                  className={`mm-own-colour${selected.customColor ? " active" : ""}`}
                  aria-label={words.ownFrameColour}
                  title={words.ownFrameColour}
                  value={hexFromArgb(selected.customColor, folderColour(selected.colorId).light)}
                  onChange={(event) =>
                    continueEdit(selected.id, { customColor: argbFromHex(event.target.value) })
                  }
                  onBlur={endContinuing}
                />
              </div>
              <div className="toolbar-menu-sep" />
              <MenuHeading>{words.nodeTextColourLabel}</MenuHeading>
              <div className="toolbar-menu-row">
                <input
                  type="color"
                  className={`mm-own-colour${selected.textColor ? " active" : ""}`}
                  aria-label={words.ownNodeTextColour}
                  title={words.ownNodeTextColour}
                  value={hexFromArgb(selected.textColor, "#23211d")}
                  onChange={(event) =>
                    continueEdit(selected.id, { textColor: argbFromHex(event.target.value) })
                  }
                  onBlur={endContinuing}
                />
                <span className="small mm-colour-state">
                  {selected.textColor ? words.colourOwnWord : words.colourFromTheme}
                </span>
                <button
                  type="button"
                  className="compact"
                  disabled={!selected.textColor}
                  onClick={() => updateNode(selected.id, { textColor: 0 })}
                >
                  <Icon name="format_color_reset" size={18} />
                  {words.themeColourButton}
                </button>
              </div>
            </ToolbarMenu>

            <span className="toolbar-sep" />

            <ToolbarMenu
              label={words.nodeFontLabel}
              keepCaret
              face={
                <span className="mm-font-face" style={{ fontFamily: cssFont(selected.font) }}>
                  Aa
                </span>
              }
            >
              {(close) => (
                <div className="toolbar-menu-choices">
                  {fonts.map((font) => {
                    const on = (selected.font ?? "body") === font.id;
                    return (
                      <button
                        key={font.id}
                        type="button"
                        className={`compact menu-item${on ? " on" : ""}`}
                        aria-pressed={on}
                        style={{ fontFamily: cssFont(font.id) }}
                        onClick={() => {
                          updateNode(selected.id, { font: font.id });
                          close();
                        }}
                      >
                        {font.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </ToolbarMenu>
            <span className="mm-size-group">
              <button
                type="button"
                className="compact icon-only"
                title={words.smallerTextWord}
                aria-label={words.smallerTextWord}
                disabled={(selected.fontSize ?? 15) <= MIN_FONT}
                onClick={() =>
                  updateNode(selected.id, {
                    fontSize: clamp(Math.round((selected.fontSize ?? 15) - 1), MIN_FONT, MAX_FONT),
                  })
                }
              >
                <Icon name="text_decrease" size={18} />
              </button>
              <SizeInput
                className="mm-size"
                value={selected.fontSize ?? 15}
                min={MIN_FONT}
                max={MAX_FONT}
                label={words.textSizeLabel}
                onCommit={(size) => updateNode(selected.id, { fontSize: size })}
                onDone={() => svgRef.current?.focus({ preventScroll: true })}
              />
              <button
                type="button"
                className="compact icon-only"
                title={words.largerTextWord}
                aria-label={words.largerTextWord}
                disabled={(selected.fontSize ?? 15) >= MAX_FONT}
                onClick={() =>
                  updateNode(selected.id, {
                    fontSize: clamp(Math.round((selected.fontSize ?? 15) + 1), MIN_FONT, MAX_FONT),
                  })
                }
              >
                <Icon name="text_increase" size={18} />
              </button>
            </span>
            <button
              type="button"
              className={`compact icon-only${selected.bold ? " on" : ""}`}
              title={words.bold}
              aria-label={words.bold}
              aria-pressed={Boolean(selected.bold)}
              onClick={() => updateNode(selected.id, { bold: !selected.bold })}
            >
              <Icon name="format_bold" />
            </button>
            <button
              type="button"
              className={`compact icon-only${selected.italic ? " on" : ""}`}
              title={words.italic}
              aria-label={words.italic}
              aria-pressed={Boolean(selected.italic)}
              onClick={() => updateNode(selected.id, { italic: !selected.italic })}
            >
              <Icon name="format_italic" />
            </button>
            <ToolbarMenu label={words.alignMenu} icon={alignIcon} keepCaret>
              {(close) => (
                <div className="toolbar-menu-choices">
                  {aligns.map(([value, icon, label]) => {
                    const on = (selected.align ?? "center") === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        className={`compact menu-item${on ? " on" : ""}`}
                        aria-pressed={on}
                        onClick={() => {
                          updateNode(selected.id, { align: value });
                          close();
                        }}
                      >
                        <Icon name={icon} size={18} />
                        {label}
                      </button>
                    );
                  })}
                </div>
              )}
            </ToolbarMenu>
            <button
              type="button"
              className="compact icon-only"
              title={selected.shape === "oval" ? words.shapeRectangle : words.shapeOval}
              aria-label={selected.shape === "oval" ? words.shapeRectangle : words.shapeOval}
              onClick={() =>
                updateNode(selected.id, { shape: selected.shape === "oval" ? "rectangle" : "oval" })
              }
            >
              <Icon name={selected.shape === "oval" ? "crop_square" : "circle"} />
            </button>

            <span className="toolbar-sep" />

            <button
              type="button"
              className="compact icon-only"
              onClick={() => setInkFor(selected.id)}
              title={words.inkLabelTitle}
              aria-label={words.inkLabelTitle}
            >
              <Icon name="draw" />
            </button>
            <ToolbarMenu label={words.moreMenu} icon="more_vert" keepCaret panelClassName="mm-more-panel">
              {(close) => (
                <>
                  {connections.length > 0 ? (
                    <>
                      <MenuHeading>{words.connectionsLabel}</MenuHeading>
                      <ul className="mm-connections">
                        {connections.map(({ edge, other }) => (
                          <li key={edge.id}>
                            <span className="mm-connection-name">{nodeName(other)}</span>
                            <button
                              type="button"
                              className="compact icon-only"
                              onClick={() => disconnect(edge.id)}
                              title={`${words.disconnectWord}: ${nodeName(other)}`}
                              aria-label={`${words.disconnectWord}: ${nodeName(other)}`}
                            >
                              <Icon name="close" size={16} />
                            </button>
                          </li>
                        ))}
                      </ul>
                      <p className="small toolbar-menu-note">{words.connectionsAbout}</p>
                      <div className="toolbar-menu-sep" />
                    </>
                  ) : null}
                  {(childCount.get(selected.id) ?? 0) > 0 ? (
                    <button
                      type="button"
                      className="compact menu-item"
                      onClick={() => {
                        updateNode(selected.id, { collapsed: !selected.collapsed });
                        close();
                      }}
                    >
                      <Icon name={selected.collapsed ? "unfold_more" : "unfold_less"} size={18} />
                      {selected.collapsed ? words.expandBranch : words.collapseBranch}
                    </button>
                  ) : null}
                  {(selected.ink?.length ?? 0) > 0 ? (
                    <button
                      type="button"
                      className="compact menu-item"
                      onClick={() => {
                        updateNode(selected.id, { ink: [] });
                        close();
                      }}
                    >
                      <Icon name="ink_eraser" size={18} />
                      {words.inkLabelRemove}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="compact menu-item mm-danger-item"
                    onClick={() => {
                      close();
                      deleteSelected();
                    }}
                  >
                    <Icon name="delete" size={18} />
                    {words.deleteNode}
                  </button>
                </>
              )}
            </ToolbarMenu>
          </div>
        ) : null}

        {showHelp ? (
          <div className="hw-help mm-help" role="dialog" aria-label={words.shortcutsWord} data-mm-overlay="">
            <div className="row-spread">
              <p className="eyebrow" style={{ margin: 0 }}>
                {words.shortcutsWord}
              </p>
              <button
                type="button"
                className="compact icon-only"
                onClick={() => setShowHelp(false)}
                aria-label={words.closeWord}
                title={words.closeWord}
              >
                <Icon name="close" />
              </button>
            </div>
            <dl className="hw-help-list">
              {mapShortcuts(words).map(([keys, what]) => (
                <div key={what}>
                  <dt>
                    {keys.map((combo, at) => (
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

        {/* Przybliżenie i pełny ekran: w rogu planszy, jak na tablecie. */}
        <div className="mm-dock" data-mm-overlay="" role="group" aria-label={words.mapViewControls}>
          <button
            type="button"
            className="compact icon-only"
            onClick={() => zoomAt(1 / 1.1)}
            title={`${words.zoomOutWord} (Ctrl −)`}
            aria-label={words.zoomOutWord}
          >
            <Icon name="zoom_out" />
          </button>
          <button
            type="button"
            className="compact mm-zoom-label"
            onClick={() => zoomAt(1, 0.5, 0.5, 1)}
            title={words.zoomActualSize}
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            className="compact icon-only"
            onClick={() => zoomAt(1.1)}
            title={`${words.zoomInWord} (Ctrl +)`}
            aria-label={words.zoomInWord}
          >
            <Icon name="zoom_in" />
          </button>
          <button
            type="button"
            className="compact icon-only"
            onClick={fitToView}
            title={words.fitAll}
            aria-label={words.fitAll}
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
            className={`compact icon-only mm-help-button${showHelp ? " on" : ""}`}
            onClick={() => setShowHelp((open) => !open)}
            title={words.shortcutsWord}
            aria-label={words.shortcutsWord}
            aria-expanded={showHelp}
          >
            <Icon name="keyboard" />
          </button>
        </div>
      </div>

      {/* Powodzenie zapisu pokazuje napis przy przycisku - zielona ramka nad
          mapą przeskakiwałaby przy każdym autozapisie. Pełny błąd też stoi
          tutaj, przy przycisku: na górze spychał całą mapę w dół. */}
      {shownError && !fullscreen ? (
        <p className="error" style={{ margin: "0 0 10px 0" }}>
          {shownError}
        </p>
      ) : null}

      {fullscreen ? null : (
        <div className="save-row">
          {saveButton}
          {saveStatus}
        </div>
      )}

      {inkNode ? (
        <MindInkDialog
          onClose={() => setInkFor(null)}
          onDone={(strokes: Stroke[]) => {
            remember();
            setNodes((list) =>
              list.map((node) => (node.id === inkNode.id ? fitInkLabel(node, strokes) : node)),
            );
            setInkFor(null);
          }}
        />
      ) : null}
    </form>
  );
}

/*
  Kółko pod węzłem, które zwija i rozwija jego gałąź (chevron w aplikacji).
  Zwinięta gałąź pokazuje w kółku, ile węzłów schowała. Rozwiniętą widać
  dopiero przy wskazaniu albo zaznaczeniu węzła - plansza nie jest usiana
  kółkami. Rozmiar w pikselach ekranu: przy oddaleniu nie znika, przy
  przybliżeniu nie rośnie do talerza.
*/
function BranchToggle({
  node,
  px,
  zoom,
  hidden,
  label,
  onToggle,
}: {
  node: MindNode;
  px: number;
  zoom: number;
  hidden: number;
  label: string;
  onToggle: () => void;
}) {
  const width = node.width ?? 160;
  const height = node.height ?? 64;
  const collapsed = Boolean(node.collapsed);
  const r = (collapsed ? clamp(10 * zoom, 9, 13) : clamp(8 * zoom, 7, 11)) * px;
  const cx = node.x + width / 2;
  const cy = node.y + height + r + 4 * px;
  const toggle = (event: React.SyntheticEvent) => {
    event.stopPropagation();
    onToggle();
  };
  return (
    <g
      className={`mm-toggle${collapsed ? " mm-toggle-closed" : ""}`}
      role="button"
      tabIndex={-1}
      aria-label={label}
      aria-expanded={!collapsed}
      onPointerDown={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
      onClick={toggle}
    >
      <title>{label}</title>
      <circle cx={cx} cy={cy} r={r} />
      {collapsed ? (
        <text x={cx} y={cy} fontSize={(hidden > 99 ? 8 : 10) * px} textAnchor="middle" dominantBaseline="central">
          {hidden > 0 ? hidden : "+"}
        </text>
      ) : (
        <path d={`M ${cx - r * 0.45} ${cy} L ${cx + r * 0.45} ${cy}`} />
      )}
    </g>
  );
}

/** Ramka zaznaczenia - kilka pikseli od węzła, jak wokół obiektu na tablicy. */
function SelectionFrame({ node, px, dashed = false }: { node: MindNode; px: number; dashed?: boolean }) {
  const pad = 5 * px;
  return (
    <rect
      className={`mm-selection${dashed ? " mm-selection-dashed" : ""}`}
      x={node.x - pad}
      y={node.y - pad}
      width={(node.width ?? 160) + 2 * pad}
      height={(node.height ?? 64) + 2 * pad}
      rx={8 * px}
    />
  );
}

/*
  Ramka i uchwyty zaznaczonego węzła: kółko na prawym boku ciągnie nowe
  połączenie (albo nowy węzeł, gdy puścić je na pustym miejscu), kwadrat
  w rogu zmienia rozmiar. Też w pikselach ekranu.
*/
function NodeHandles({
  node,
  px,
  zoom,
  connectLabel,
  resizeLabel,
  onConnect,
  onResize,
}: {
  node: MindNode;
  px: number;
  zoom: number;
  connectLabel: string;
  resizeLabel: string;
  onConnect: (event: React.PointerEvent) => void;
  onResize: (event: React.PointerEvent) => void;
}) {
  const width = node.width ?? 160;
  const height = node.height ?? 64;
  const pad = 5 * px;
  const r = clamp(10 * zoom, 9, 13) * px;
  const cx = node.x + width + pad;
  const cy = node.y + height / 2;
  const a = r * 0.45;
  const grip = clamp(9 * zoom, 8, 11) * px;
  return (
    <g className="mm-handles">
      <SelectionFrame node={node} px={px} />
      <g
        className="mm-connect-handle"
        role="button"
        aria-label={connectLabel}
        onPointerDown={onConnect}
        onDoubleClick={(event) => event.stopPropagation()}
      >
        <title>{connectLabel}</title>
        <circle cx={cx} cy={cy} r={r} />
        <path d={`M ${cx - a} ${cy} L ${cx + a} ${cy} M ${cx} ${cy - a} L ${cx} ${cy + a}`} />
      </g>
      <rect
        className="mm-resize-handle"
        role="button"
        aria-label={resizeLabel}
        x={node.x + width + pad - grip / 2}
        y={node.y + height + pad - grip / 2}
        width={grip}
        height={grip}
        rx={2 * px}
        onPointerDown={onResize}
        onDoubleClick={(event) => event.stopPropagation()}
      >
        <title>{resizeLabel}</title>
      </rect>
    </g>
  );
}
