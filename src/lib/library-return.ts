/*
  Powrót z notatki do tego widoku biblioteki, z którego się do niej weszło.

  Biblioteka trzyma folder, wyszukiwanie, ulubione, rodzaj i stronę w adresie
  (/library?folder=...). Odnośnik do notatki niesie ten adres w parametrze
  `back`, a „Wróć do listy" i znak Kajet w notatce wracają dokładnie tam.
  Liczy się widok, w którym człowiek był, a nie folder notatki: notatka
  z Matematyki otwarta w „Wszystkie" wraca do „Wszystkie". Dlatego `back` jest
  w odnośniku zawsze, także gdy widok nie ma żadnych parametrów - wtedy niesie
  samo ALL_NOTES. Dopiero gdy `back` w adresie nie ma wcale (notatka otwarta
  z zakładki albo z odnośnika spoza biblioteki), powrót prowadzi do folderu,
  w którym notatka leży.

  Nowa notatka dostaje `back` tak samo, a po pierwszym zapisie adres
  /note/<id> przejmuje go od strony nowej notatki (freshNoteHref).

  Plik nie ma zależności (bez bazy), bo czytają go też komponenty po stronie
  przeglądarki.

  Parametr przychodzi z adresu, więc mógłby go podsunąć ktokolwiek: zostają
  z niego tylko znane klucze biblioteki o rozsądnej długości, a wynik zawsze
  zaczyna się od /library. Nie da się nim wyprowadzić nikogo poza serwis.
*/

const KEYS = ["q", "folder", "favorites", "kind", "page"] as const;
const MAX_VALUE = 200;

function cleaned(source: URLSearchParams): URLSearchParams {
  const result = new URLSearchParams();
  for (const key of KEYS) {
    const value = source.get(key);
    if (value === null || value === "" || value.length > MAX_VALUE) continue;
    if (key === "page" && !/^\d{1,5}$/.test(value)) continue;
    if (key === "favorites" && value !== "1") continue;
    result.set(key, value);
  }
  return result;
}

/** Widok biblioteki zapisany w `back` - tylko znane parametry. */
export function libraryState(params: Partial<Record<(typeof KEYS)[number], string>>): string {
  const source = new URLSearchParams();
  for (const key of KEYS) {
    const value = params[key];
    if (value) source.set(key, value);
  }
  return cleaned(source).toString();
}

/** Folder w bibliotece - bez folderu to „Wszystkie". */
export function libraryHref(folderId: string | null | undefined): string {
  return folderId ? `/library?folder=${encodeURIComponent(folderId)}` : "/library";
}

/** Widok „Wszystkie" - biblioteka bez parametrów. */
export const ALL_NOTES = "all";
const MAX_BACK = 1000;

/** Wartość `back` dla widoku biblioteki (pusty widok to ALL_NOTES). */
function backValue(back: string): string {
  return back && back.length <= MAX_BACK ? back : ALL_NOTES;
}

/** Odnośnik do notatki, który pamięta, skąd się przyszło. */
export function noteHref(noteId: string, back: string): string {
  return `/note/${encodeURIComponent(noteId)}?back=${encodeURIComponent(backValue(back))}`;
}

/**
 * Adres świeżo założonej notatki. `back` to wartość ze strony nowej notatki
 * (z adresu albo z pola formularza); bez niej adres jest gołe /note/<id>.
 */
export function freshNoteHref(noteId: string, back: unknown): string {
  return typeof back === "string" ? noteHref(noteId, back) : `/note/${noteId}`;
}

/**
 * Adres „Wróć do listy". Jest `back` - wraca do tego widoku biblioteki
 * (nieznane albo podrobione wartości znaczą „Wszystkie"). Nie ma go - do
 * folderu notatki.
 */
export function libraryReturn(back: string | string[] | undefined, folderId: string | null | undefined): string {
  const raw = Array.isArray(back) ? back[0] : back;
  if (typeof raw === "string") {
    if (raw.length > MAX_BACK) return "/library";
    const state = cleaned(new URLSearchParams(raw.replace(/^\?/, ""))).toString();
    return state ? `/library?${state}` : "/library";
  }
  return libraryHref(folderId);
}
