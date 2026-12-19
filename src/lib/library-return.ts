import { libraryHref } from "./new-note-folder";

/*
  Powrót z notatki do tego widoku biblioteki, z którego się do niej weszło.

  Biblioteka trzyma folder, wyszukiwanie, ulubione, rodzaj i stronę w adresie
  (/library?folder=...). Odnośnik do notatki niesie ten adres w parametrze
  `back`, a „Wróć do listy" i znak Kajet w notatce wracają dokładnie tam.
  Bez niego (notatka otwarta z zakładki, świeżo założona) powrót prowadzi
  do folderu, w którym notatka leży - zamiast do „Wszystkie".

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

/** Odnośnik do notatki, który pamięta, skąd się przyszło. */
export function noteHref(noteId: string, back: string): string {
  const path = `/note/${encodeURIComponent(noteId)}`;
  return back ? `${path}?back=${encodeURIComponent(back)}` : path;
}

/** Adres „Wróć do listy": widok z `back` albo folder notatki. */
export function libraryReturn(back: string | string[] | undefined, folderId: string | null | undefined): string {
  const raw = Array.isArray(back) ? back[0] : back;
  if (raw && raw.length <= 1000) {
    const state = cleaned(new URLSearchParams(raw.replace(/^\?/, ""))).toString();
    if (state) return `/library?${state}`;
  }
  return libraryHref(folderId);
}
