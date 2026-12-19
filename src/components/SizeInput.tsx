"use client";

/*
  Rozmiar pisma między A− a A+: liczba, którą da się też wpisać.

  Przyciski idą po jednym kroku, więc z 15 do 40 trzeba było klikać
  dwadzieścia pięć razy. Teraz klik w liczbę zaznacza ją całą - wpisuje się
  nową i Enter (albo klik obok) ją przyjmuje. Wartość spoza przedziału
  dosuwa się do brzegu, a coś, co liczbą nie jest, wraca do poprzedniej.
  Esc porzuca wpisane, strzałki w górę i w dół działają jak A+ i A−.

  Zmiana idzie dopiero po zatwierdzeniu, nie przy każdej cyfrze: w drodze
  do „24" węzeł nie skacze przez „2", a cofanie ma jeden krok, nie dwa.
*/

import { useRef, useState } from "react";

export function SizeInput({
  value,
  min,
  max,
  label,
  onCommit,
  step,
  onDone,
  className,
}: {
  value: number;
  min: number;
  max: number;
  /** Nazwa pola dla czytnika ekranu i podpowiedzi. */
  label: string;
  onCommit: (size: number) => void;
  /** Następna wartość po strzałce; domyślnie o jeden. */
  step?: (current: number, direction: 1 | -1) => number;
  /** Po Enter albo Esc: dokąd wraca klawiatura (np. na planszę). */
  onDone?: () => void;
  className?: string;
}) {
  const current = Math.round(value);
  const [draft, setDraft] = useState<string | null>(null);
  /** Esc: wyjście z pola bez przyjmowania tego, co wpisano. */
  const dropDraft = useRef(false);

  function commit(text: string | null) {
    setDraft(null);
    if (dropDraft.current) {
      dropDraft.current = false;
      return;
    }
    if (text === null) return;
    const typed = Number.parseFloat(text.replace(",", "."));
    if (!Number.isFinite(typed)) return;
    const next = Math.min(max, Math.max(min, Math.round(typed)));
    if (next !== current) onCommit(next);
  }

  function nudge(direction: 1 | -1) {
    const next = Math.min(max, Math.max(min, step ? step(current, direction) : current + direction));
    setDraft(null);
    if (next !== current) onCommit(next);
  }

  return (
    <input
      type="text"
      inputMode="numeric"
      autoComplete="off"
      spellCheck={false}
      className={`size-input${className ? ` ${className}` : ""}`}
      aria-label={label}
      title={`${label}: ${min}–${max}`}
      maxLength={3}
      value={draft ?? String(current)}
      onFocus={(event) => event.currentTarget.select()}
      onChange={(event) => setDraft(event.target.value.replace(/[^0-9.,]/g, ""))}
      onBlur={() => commit(draft)}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          // Blur przyjmuje wartość - jedno miejsce, bez podwójnego zapisu.
          event.currentTarget.blur();
          onDone?.();
        } else if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          dropDraft.current = true;
          event.currentTarget.blur();
          onDone?.();
        } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
          event.preventDefault();
          nudge(event.key === "ArrowUp" ? 1 : -1);
        }
      }}
    />
  );
}
