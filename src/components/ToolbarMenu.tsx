"use client";

/*
  Rozwijane menu w pasku narzędzi edytora.

  Paski edytorów miały wszystko na wierzchu - i przez to jechały w bok,
  z paskiem przewijania i uciętymi przyciskami. Rzeczy, po które sięga się
  rzadko (tło strony, wstawianie tabeli, krój całej notatki, własne barwy),
  siedzą teraz pod jednym przyciskiem, a na wierzchu zostaje to, czego używa
  się co chwilę.

  Okienko otwiera się pod przyciskiem i nie wychodzi poza okno przeglądarki
  (przesuwa się w bok, gdy przycisk stoi przy prawym brzegu). Zamyka je
  kliknięcie obok, Escape albo wybór pozycji, która sama woła `close`.

  `keepCaret` jest dla notatki tekstowej: przyciski menu nie zabierają wtedy
  kursora z pola do pisania, więc zaznaczone słowo zostaje zaznaczone.
*/

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/lib/icon-names";

export function ToolbarMenu({
  label,
  icon,
  text,
  swatch,
  face,
  on = false,
  disabled = false,
  keepCaret = false,
  open: openProp,
  onOpenChange,
  className,
  panelClassName,
  children,
}: {
  /** Nazwa menu: podpowiedź przycisku i podpis okienka dla czytnika ekranu. */
  label: string;
  icon?: IconName;
  /** Napis na przycisku. Bez niego przycisk ma samą ikonę. */
  text?: ReactNode;
  /** Kółko barwy na przycisku (np. barwa pisaka). */
  swatch?: string;
  /** Własny wygląd przycisku zamiast ikony (np. kreska wybranej grubości). */
  face?: ReactNode;
  /** Podświetla przycisk, gdy w menu coś jest włączone. */
  on?: boolean;
  disabled?: boolean;
  keepCaret?: boolean;
  /** Sterowanie z zewnątrz - gdy otwarcie ma coś zapamiętać (zaznaczenie). */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  panelClassName?: string;
  children: ReactNode | ((close: () => void) => ReactNode);
}) {
  const [openState, setOpenState] = useState(false);
  const open = openProp ?? openState;
  const wrapRef = useRef<HTMLSpanElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelId = useId();
  const [shift, setShift] = useState(0);

  const setOpen = useCallback(
    (next: boolean) => {
      if (openProp === undefined) setOpenState(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange],
  );
  const close = useCallback(() => setOpen(false), [setOpen]);

  // Kliknięcie obok zamyka okienko. Łapane w fazie przechwytywania, żeby
  // zadziałało także nad pulpitem, który sam przechwytuje wskaźnik.
  // Kliknięcie w inny przycisk paska działa od razu, ale kliknięcie w miejsce
  // oznaczone `data-menu-guard` (kartka edytora odręcznego) tylko zamyka menu:
  // inaczej zamykanie palety stawiałoby na kartce kropkę.
  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (target && wrapRef.current?.contains(target)) return;
      if (target?.closest?.("[data-menu-guard]") && !target.closest("button, a, input, select, textarea")) {
        event.preventDefault();
        event.stopPropagation();
      }
      setOpen(false);
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [open, setOpen]);

  // Okienko nie wychodzi poza okno: przy prawym brzegu przesuwa się w lewo.
  useLayoutEffect(() => {
    if (!open) {
      setShift(0);
      return;
    }
    const panel = panelRef.current;
    if (!panel) return;
    const box = panel.getBoundingClientRect();
    const room = document.documentElement.clientWidth;
    const left = box.left - shift;
    const right = left + box.width;
    let next = 0;
    if (right > room - 8) next = room - 8 - right;
    if (left + next < 8) next = 8 - left;
    if (next !== shift) setShift(next);
    // Liczymy raz po otwarciu - pozycja przycisku w trakcie się nie zmienia.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const keep = keepCaret ? (event: React.MouseEvent) => event.preventDefault() : undefined;
  // W okienku kursor zostaje w notatce przy przyciskach i tle okienka, ale
  // pola (wybór barwy, lista, liczba) muszą dostać skupienie jak zwykle.
  const keepInPanel = keepCaret
    ? (event: React.MouseEvent) => {
        const target = event.target as HTMLElement;
        if (!target.closest("input, select, textarea, label")) event.preventDefault();
      }
    : undefined;

  return (
    <span
      ref={wrapRef}
      className={`toolbar-menu${className ? ` ${className}` : ""}`}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          // Escape zamyka samo menu - nie wychodzi z pełnego ekranu ani nie
          // zdejmuje zaznaczenia w edytorze.
          event.stopPropagation();
          event.preventDefault();
          close();
          if (!keepCaret) triggerRef.current?.focus();
        }
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        className={`compact toolbar-menu-trigger${text ? "" : " icon-only"}${on || open ? " on" : ""}`}
        title={label}
        aria-label={label}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        disabled={disabled}
        onMouseDown={keep}
        onClick={() => setOpen(!open)}
      >
        {face ? (
          face
        ) : swatch ? (
          <span className="toolbar-menu-swatch" style={{ background: swatch }} aria-hidden="true" />
        ) : icon ? (
          <Icon name={icon} size={text ? 18 : 20} filled={on} />
        ) : null}
        {text ? <span className="toolbar-menu-text">{text}</span> : null}
        {text ? <Icon name="expand_more" size={16} className="toolbar-menu-caret" /> : null}
      </button>
      {open ? (
        <div
          ref={panelRef}
          id={panelId}
          role="group"
          aria-label={label}
          className={`toolbar-menu-panel${panelClassName ? ` ${panelClassName}` : ""}`}
          style={shift ? { transform: `translateX(${shift}px)` } : undefined}
          onMouseDown={keepInPanel}
        >
          {typeof children === "function" ? children(close) : children}
        </div>
      ) : null}
    </span>
  );
}

/** Tytuł grupy w okienku menu. */
export function MenuHeading({ children }: { children: ReactNode }) {
  return <p className="toolbar-menu-heading">{children}</p>;
}
