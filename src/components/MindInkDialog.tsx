"use client";

/*
  Okienko „Podpis rysikiem" dla węzła mapy myśli - to samo, co w aplikacji
  otwiera przycisk z piórem (DrawingDialog). Pisze się myszką, rysikiem
  tabletu graficznego albo palcem; po „Gotowe" kreski trafiają do węzła
  (fitInkLabel dopasowuje je do jego ramki, tak jak MindMapInk.fitted).

  Kreski mają kształt zapisu z aplikacji: sześć liczb na punkt (x, y, czas,
  nacisk, pochylenie, obrót), pióro, barwa atramentu domyślna dla motywu.
  Na planszy podpis i tak rysuje się barwą węzła - jak na tablecie.
*/

import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { useWords } from "@/components/LanguageProvider";
import { packStrokePoint, type Stroke } from "@/lib/document";
import { inkLabelPath } from "@/lib/mindmap-look";

/** Miara kartki w okienku, jak w aplikacji: 560 punktów szerokości. */
const SHEET_W = 560;
const SHEET_H = 240;
/** Atrament z motywu (#23211d) - ten sam, co domyślne pióro aplikacji. */
const DEFAULT_INK = 0xff23211d | 0;

function inputKind(pointerType: string): string {
  if (pointerType === "pen") return "stylus";
  if (pointerType === "touch") return "finger";
  return "mouse";
}

function strokeId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `ink-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function MindInkDialog({
  onDone,
  onClose,
}: {
  onDone: (strokes: Stroke[]) => void;
  onClose: () => void;
}) {
  const words = useWords();
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const drawing = useRef<{ pointer: number; started: number; stroke: Stroke } | null>(null);
  const sheetRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const toSheet = useCallback((clientX: number, clientY: number) => {
    const rect = sheetRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return { x: 0, y: 0 };
    return {
      x: ((clientX - rect.left) / rect.width) * SHEET_W,
      y: ((clientY - rect.top) / rect.height) * SHEET_H,
    };
  }, []);

  function onPointerDown(event: React.PointerEvent<SVGSVGElement>) {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const { x, y } = toSheet(event.clientX, event.clientY);
    const pressure = event.pressure > 0 ? event.pressure : 0.5;
    const stroke: Stroke = {
      id: strokeId(),
      tool: "pen",
      color: DEFAULT_INK,
      size: 2,
      epsilon: 0.1,
      input: inputKind(event.pointerType),
      points: packStrokePoint(x, y, 0, pressure),
    };
    drawing.current = { pointer: event.pointerId, started: event.timeStamp, stroke };
    setStrokes((list) => [...list, stroke]);
  }

  function onPointerMove(event: React.PointerEvent<SVGSVGElement>) {
    const current = drawing.current;
    if (!current || current.pointer !== event.pointerId) return;
    const samples = event.nativeEvent.getCoalescedEvents?.() ?? [];
    const list = samples.length > 0 ? samples : [event.nativeEvent];
    const points = [...current.stroke.points];
    for (const sample of list) {
      const { x, y } = toSheet(sample.clientX, sample.clientY);
      const pressure = sample.pressure > 0 ? sample.pressure : 0.5;
      points.push(...packStrokePoint(x, y, Math.max(0, sample.timeStamp - current.started), pressure));
    }
    const stroke = { ...current.stroke, points };
    current.stroke = stroke;
    setStrokes((all) => all.map((entry) => (entry.id === stroke.id ? stroke : entry)));
  }

  function onPointerUp(event: React.PointerEvent<SVGSVGElement>) {
    const current = drawing.current;
    if (!current || current.pointer !== event.pointerId) return;
    drawing.current = null;
    // Samo stuknięcie zostawia kropkę - jak na kartce, a nie znika.
    if (current.stroke.points.length < 12) {
      const [x, y, , pressure] = current.stroke.points;
      const dot = {
        ...current.stroke,
        points: [...current.stroke.points, ...packStrokePoint(x + 0.5, y + 0.5, 8, pressure)],
      };
      setStrokes((all) => all.map((entry) => (entry.id === dot.id ? dot : entry)));
    }
  }

  return (
    <div
      className="confirm-veil"
      role="dialog"
      aria-modal="true"
      aria-label={words.inkLabelTitle}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="confirm-box mm-ink-box">
        <p className="eyebrow">{words.inkLabelTitle}</p>
        <p className="small" style={{ margin: "0 0 10px" }}>
          {words.inkLabelAbout}
        </p>
        <svg
          ref={sheetRef}
          className="mm-ink-sheet"
          viewBox={`0 0 ${SHEET_W} ${SHEET_H}`}
          role="img"
          aria-label={words.inkLabelSheet}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <line x1="24" x2={SHEET_W - 24} y1={SHEET_H * 0.68} y2={SHEET_H * 0.68} className="mm-ink-line" />
          {strokes.map((stroke) => (
            <path key={stroke.id} d={inkLabelPath(stroke)} className="mm-ink-stroke" />
          ))}
        </svg>
        <div className="confirm-actions mm-ink-actions">
          <button
            type="button"
            className="compact icon-only"
            onClick={() => setStrokes((list) => list.slice(0, -1))}
            disabled={strokes.length === 0}
            title={words.undoWord}
            aria-label={words.undoWord}
          >
            <Icon name="undo" />
          </button>
          <button
            type="button"
            className="compact"
            onClick={() => setStrokes([])}
            disabled={strokes.length === 0}
          >
            <Icon name="delete_sweep" size={18} />
            {words.inkLabelClear}
          </button>
          <span style={{ flex: 1 }} />
          <button type="button" onClick={onClose}>
            {words.cancel}
          </button>
          <button
            type="button"
            className="primary"
            disabled={strokes.length === 0}
            onClick={() => onDone(strokes)}
          >
            {words.inkLabelDone}
          </button>
        </div>
      </div>
    </div>
  );
}
