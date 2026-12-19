import type { Page } from "../document";

/*
  Historia zmian kartki: cofnij i ponów.

  Zmiana to różnica między stronami przed i po - po identyfikatorach, tak jak
  scala je edycja na żywo. Dzięki temu cofnięcie dotyka tylko tego, co zrobił
  ten człowiek: kreska dorysowana w tym czasie na tablecie zostaje, a cofnięcie
  gumki przywraca dokładnie zjedzone kreski, nawet gdy obok przybyły nowe.

  Wysokość strony nie wchodzi do historii - strona tylko rośnie (tak samo pilnuje
  tego serwer), więc cofnięcie kreski przy dolnej krawędzi nie skraca kartki.
  Nowa strona dołożona przez taką kreskę znika przy cofnięciu, ale tylko pusta:
  jeśli ktoś zdążył na niej pisać, zostaje razem z jego pismem.
*/

export type Collection = "strokes" | "shapes" | "texts" | "images";
export const COLLECTIONS: Collection[] = ["strokes", "shapes", "texts", "images"];

type Item = { id: string };

/** Jedna rzecz na stronie: przed i po (null = jej nie było / nie ma). */
export type ItemEdit = {
  pageId: string;
  collection: Collection;
  id: string;
  before: Item | null;
  after: Item | null;
  /** Miejsce w spisie - tam wraca rzecz przywrócona. */
  index: number;
};

/** Cała strona dołożona albo zabrana. */
export type PageEdit = {
  kind: "insert" | "remove";
  index: number;
  page: Page;
};

export type Change = { items: ItemEdit[]; pages: PageEdit[] };

export function emptyChange(change: Change | null | undefined): boolean {
  return !change || (change.items.length === 0 && change.pages.length === 0);
}

function listOf(page: Page, collection: Collection): Item[] {
  return (page[collection] as Item[] | undefined) ?? [];
}

function sameItem(a: Item, b: Item): boolean {
  if (a === b) return true;
  // Edycja na żywo podmienia obiekty na scalone kopie - treść ta sama.
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Różnica dwóch wersji tej samej strony. */
export function diffPage(before: Page, after: Page): ItemEdit[] {
  if (before === after) return [];
  const edits: ItemEdit[] = [];
  for (const collection of COLLECTIONS) {
    const was = listOf(before, collection);
    const now = listOf(after, collection);
    if (was === now) continue;
    const old = new Map(was.map((item, index) => [item.id, { item, index }]));
    const fresh = new Map(now.map((item, index) => [item.id, { item, index }]));
    for (const [id, entry] of old) {
      const next = fresh.get(id);
      if (!next) {
        edits.push({ pageId: after.id, collection, id, before: entry.item, after: null, index: entry.index });
      } else if (!sameItem(entry.item, next.item)) {
        edits.push({ pageId: after.id, collection, id, before: entry.item, after: next.item, index: next.index });
      }
    }
    for (const [id, entry] of fresh) {
      if (!old.has(id)) {
        edits.push({ pageId: after.id, collection, id, before: null, after: entry.item, index: entry.index });
      }
    }
  }
  return edits;
}

/** Różnica dwóch spisów stron: dołożone i zabrane strony oraz zmiany na wspólnych. */
export function diffPages(before: Page[], after: Page[]): Change {
  const change: Change = { items: [], pages: [] };
  if (before === after) return change;
  const old = new Map(before.map((page, index) => [page.id, { page, index }]));
  const fresh = new Map(after.map((page, index) => [page.id, { page, index }]));
  for (const [id, entry] of old) {
    if (!fresh.has(id)) change.pages.push({ kind: "remove", index: entry.index, page: entry.page });
  }
  for (const [id, entry] of fresh) {
    const was = old.get(id);
    if (!was) {
      change.pages.push({ kind: "insert", index: entry.index, page: entry.page });
      continue;
    }
    change.items.push(...diffPage(was.page, entry.page));
  }
  return change;
}

/** Dwie zmiany jedna po drugiej jako jedna (np. gest i wzrost strony). */
export function joinChanges(first: Change, second: Change): Change {
  return { items: [...first.items, ...second.items], pages: [...first.pages, ...second.pages] };
}

function pageHasContent(page: Page): boolean {
  return COLLECTIONS.some((collection) => listOf(page, collection).length > 0);
}

function setItem(page: Page, edit: ItemEdit, value: Item | null): Page {
  const list = listOf(page, edit.collection);
  const at = list.findIndex((item) => item.id === edit.id);
  if (value === null) {
    if (at < 0) return page;
    return { ...page, [edit.collection]: list.filter((_, index) => index !== at) };
  }
  if (at >= 0) {
    if (list[at] === value) return page;
    return { ...page, [edit.collection]: list.map((item, index) => (index === at ? value : item)) };
  }
  const next = [...list];
  next.splice(Math.min(Math.max(0, edit.index), next.length), 0, value);
  return { ...page, [edit.collection]: next };
}

/**
 * Nakłada zmianę wstecz („undo") albo jeszcze raz („redo") na bieżące strony.
 * Rzeczy, których w międzyczasie ktoś się pozbył, po prostu się pomija.
 */
export function applyChange(pages: Page[], change: Change, direction: "undo" | "redo"): Page[] {
  let list = pages;
  const undo = direction === "undo";

  // Strony dołożone wracają pierwsze, żeby rzeczy miały na czym leżeć.
  const pageEdits = undo ? [...change.pages].reverse() : change.pages;
  const adding = (edit: PageEdit) => (edit.kind === "insert") !== undo;
  for (const edit of pageEdits) {
    if (!adding(edit)) continue;
    if (list.some((page) => page.id === edit.page.id)) continue;
    const next = [...list];
    next.splice(Math.min(edit.index, next.length), 0, edit.page);
    list = next;
  }

  const itemEdits = undo ? [...change.items].reverse() : change.items;
  for (const edit of itemEdits) {
    const at = list.findIndex((page) => page.id === edit.pageId);
    if (at < 0) continue;
    const page = list[at];
    const updated = setItem(page, edit, undo ? edit.before : edit.after);
    if (updated !== page) list = list.map((entry, index) => (index === at ? updated : entry));
  }

  for (const edit of pageEdits) {
    if (adding(edit)) continue;
    const at = list.findIndex((page) => page.id === edit.page.id);
    // Ostatniej strony nie zabieramy, a stronę z cudzym pismem zostawiamy.
    if (at < 0 || list.length <= 1 || (edit.kind === "insert" && pageHasContent(list[at]))) continue;
    list = list.filter((_, index) => index !== at);
  }
  return list;
}

/** Spis zmian do cofania i ponawiania, z limitem długości. */
export class EditHistory {
  private done: Change[] = [];
  private undone: Change[] = [];

  constructor(private readonly limit = 200) {}

  record(change: Change): boolean {
    if (emptyChange(change)) return false;
    this.done.push(change);
    if (this.done.length > this.limit) this.done.shift();
    this.undone = [];
    return true;
  }

  takeUndo(): Change | null {
    const change = this.done.pop() ?? null;
    if (change) this.undone.push(change);
    return change;
  }

  takeRedo(): Change | null {
    const change = this.undone.pop() ?? null;
    if (change) this.done.push(change);
    return change;
  }

  get canUndo(): boolean {
    return this.done.length > 0;
  }

  get canRedo(): boolean {
    return this.undone.length > 0;
  }

  clear() {
    this.done = [];
    this.undone = [];
  }
}
