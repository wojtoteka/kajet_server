"use client";

import { useSearchParams } from "next/navigation";

/*
  Ukryte pole `back` w formularzu edytora: widok biblioteki, z którego się
  przyszło (patrz lib/library-return.ts). Liczy się tylko przy pierwszym
  zapisie nowej notatki - serwer przenosi je wtedy do adresu /note/<id>, żeby
  „Wróć do listy" dalej prowadziło tam, skąd się przyszło, a nie do folderu,
  który wybrało się dla notatki.
*/
export function BackField() {
  const back = useSearchParams().get("back");
  return back === null ? null : <input type="hidden" name="back" value={back} />;
}
