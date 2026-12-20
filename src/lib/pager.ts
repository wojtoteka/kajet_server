/*
  Numery stron pod spisem notatek.

  Same „Wcześniejsze / Następne" kazały przy 2000 notatkach klikać dwadzieścia
  razy, żeby dojść do końca. Teraz widać pierwszą i ostatnią stronę, kilka
  wokół bieżącej i przerwę („…") tam, gdzie numery się pomija - tyle, żeby
  rząd mieścił się na telefonie.
*/

/** Tyle stron po każdej stronie bieżącej. */
const AROUND = 2;

export type PagerItem = number | "gap";

/**
 * Numery do pokazania dla strony [current] z [total]. Przerwa zastępuje
 * zawsze co najmniej dwa numery - pojedynczy pominięty numer pokazujemy
 * zamiast „…", bo zajmuje tyle samo miejsca.
 */
export function pagerItems(current: number, total: number): PagerItem[] {
  const last = Math.max(1, Math.floor(total));
  const here = Math.min(Math.max(1, Math.floor(current)), last);

  const shown = new Set<number>([1, last]);
  for (let page = here - AROUND; page <= here + AROUND; page += 1) {
    if (page >= 1 && page <= last) shown.add(page);
  }

  const sorted = [...shown].sort((a, b) => a - b);
  const items: PagerItem[] = [];
  for (const page of sorted) {
    const previous = items.length ? items[items.length - 1] : null;
    if (typeof previous === "number" && page - previous === 2) items.push(page - 1);
    else if (typeof previous === "number" && page - previous > 2) items.push("gap");
    items.push(page);
  }
  return items;
}

/** Numer strony z adresu: liczba całkowita od 1, wszystko inne to 1. */
export function pageFromParam(value: string | undefined): number {
  return Math.max(1, Math.floor(Number(value) || 1));
}
