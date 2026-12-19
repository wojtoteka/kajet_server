"use client";

import { memo, useId } from "react";
import {
  cssAlign,
  cssColor,
  cssFont,
  displayInkColor,
  strokePath,
  type Image,
  type Page,
  type Stroke,
  type TextBox,
} from "@/lib/document";
import {
  isOpenShape,
  shapeFillOpacity,
  shapePath,
  shapeStrokeOpacity,
  shapeStrokeWidth,
  shapeTransform,
  type Shape,
} from "@/lib/shapes";
import { pageHeight, pageWidth } from "@/lib/handwriting/pages";
import { pressureOutlinePath, strokeLook } from "@/lib/handwriting/ink";

/*
  Jedna kartka na pulpicie: tło, zdjęcia, kształty, atrament i pola tekstowe -
  w tej kolejności, co w aplikacji (zdjęcia pod kształtami, kształty pod
  atramentem, pola tekstowe na wierzchu).

  Komponent jest zapamiętany (memo) i dostaje tylko swoją stronę. Kreska
  rysowana właśnie na jednej kartce nie przerysowuje pozostałych, a każda
  kreska z osobna też jest zapamiętana - gumka podmienia kilka kresek, nie
  sto. Przesuwanie i przybliżanie pulpitu w ogóle tu nie zagląda: robi to
  transform na warstwie wyżej.
*/

export const SheetPage = memo(function SheetPage({
  page,
  noteBackground,
  imageUrl,
  hidden,
}: {
  page: Page;
  noteBackground: string;
  imageUrl: (asset: string) => string;
  /**
   * Rzeczy, których kartka chwilowo nie rysuje: przeciągane zaznaczenie leci
   * wtedy nad pulpitem, a edytowane pole tekstowe ma na sobie pole do pisania.
   */
  hidden?: ReadonlySet<string> | null;
}) {
  const shown = <T extends { id: string }>(list: T[] | undefined): T[] =>
    hidden && hidden.size > 0 ? (list ?? []).filter((entry) => !hidden.has(entry.id)) : (list ?? []);
  const width = pageWidth(page);
  const height = pageHeight(page);
  const kind = page.background ?? noteBackground;
  return (
    <svg
      className="hw-sheet"
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      aria-hidden="true"
    >
      <rect width={width} height={height} fill="var(--sheet)" />
      <PageBackdrop kind={kind} width={width} height={height} />
      <ItemMarks
        images={shown(page.images)}
        shapes={shown(page.shapes)}
        strokes={shown(page.strokes)}
        texts={shown(page.texts)}
        imageUrl={imageUrl}
      />
    </svg>
  );
});

/** Rzeczy kartki w kolejności aplikacji: zdjęcia, kształty, atrament, pola tekstowe. */
export function ItemMarks({
  images,
  shapes,
  strokes,
  texts,
  imageUrl,
}: {
  images: Image[];
  shapes: Shape[];
  strokes: Stroke[];
  texts: TextBox[];
  imageUrl: (asset: string) => string;
}) {
  return (
    <>
      {images.map((image) => (
        <PageImage key={image.id} image={image} href={imageUrl(image.asset)} />
      ))}
      {shapes.map((shape) => (
        <ShapeMark key={shape.id} shape={shape} />
      ))}
      {strokes.map((stroke) => (
        <StrokeMark key={stroke.id} stroke={stroke} />
      ))}
      {texts.map((box) => (
        <TextBoxMark key={box.id} box={box} />
      ))}
    </>
  );
}

export const StrokeMark = memo(function StrokeMark({ stroke }: { stroke: Stroke }) {
  const look = strokeLook(stroke);
  if (look.pressure) {
    // Pióro z rysika: wypełniony obrys o grubości z nacisku.
    const outline = pressureOutlinePath(stroke.points ?? [], look.width);
    if (!outline) return null;
    return <path d={outline} fill={displayInkColor(stroke.color)} stroke="none" />;
  }
  const path = strokePath(stroke);
  if (!path) return null;
  return (
    <path
      d={path}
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
});

export const ShapeMark = memo(function ShapeMark({ shape }: { shape: Shape }) {
  const path = shapePath(shape);
  if (!path) return null;
  const fill = shape.fill ?? 0;
  return (
    <path
      d={path}
      transform={shapeTransform(shape)}
      fill={!isOpenShape(shape.kind) && fill ? displayInkColor(fill, "none") : "none"}
      fillOpacity={!isOpenShape(shape.kind) && fill ? shapeFillOpacity(shape) : undefined}
      stroke={displayInkColor(shape.color)}
      strokeOpacity={shapeStrokeOpacity(shape)}
      strokeWidth={shapeStrokeWidth(shape)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
});

const PageImage = memo(function PageImage({ image, href }: { image: Image; href: string }) {
  const rotation = image.rotation ?? 0;
  return (
    <image
      href={href}
      x={image.x}
      y={image.y}
      width={image.width}
      height={image.height}
      preserveAspectRatio="xMidYMid meet"
      transform={
        rotation
          ? `rotate(${rotation} ${image.x + image.width / 2} ${image.y + image.height / 2})`
          : undefined
      }
    />
  );
});

/** Wysokość wiersza w polu tekstowym - TextBoxLayout.LINE_RATIO w aplikacji. */
export const TEXT_LINE_RATIO = 1.3;
/** Wyściółka pola tekstowego przy 100% (TextBoxLayout.PAD_DP). */
export const TEXT_PAD = 4;

export function textBoxStyle(box: TextBox): React.CSSProperties {
  return {
    width: "100%",
    height: "100%",
    margin: 0,
    padding: TEXT_PAD,
    boxSizing: "border-box",
    fontFamily: cssFont(box.font),
    fontSize: `${box.fontSize ?? 14}px`,
    lineHeight: TEXT_LINE_RATIO,
    color: displayInkColor(box.color),
    fontWeight: box.bold ? 600 : 400,
    fontStyle: box.italic ? "italic" : "normal",
    textDecoration: box.underline ? "underline" : "none",
    textAlign: cssAlign(box.align),
    background: box.background ? cssColor(box.background, "transparent") : "transparent",
    whiteSpace: "pre-wrap",
    overflowWrap: "break-word",
    overflow: "hidden",
  };
}

export const TextBoxMark = memo(function TextBoxMark({ box }: { box: TextBox }) {
  return (
    <foreignObject x={box.x} y={box.y} width={box.width} height={box.height}>
      <div style={textBoxStyle(box)}>{box.text ?? ""}</div>
    </foreignObject>
  );
});

const LINE_SPACING = 28;
const GRID_SPACING = 20;
const PAGE_MARGIN = 60;

/** Liniatura kartki - te same odstępy co w aplikacji i w podglądzie. */
function PageBackdrop({ kind, width, height }: { kind: string; width: number; height: number }) {
  // Każda kartka ma własny wzór: strony bywają różnej szerokości, a ten sam
  // identyfikator w kilku SVG na stronie wskazywałby zawsze pierwszy.
  const patternId = `hwbg-${useId().replace(/:/g, "")}`;
  const colour = "var(--rule)";
  if (kind === "plain") {
    return (
      <line x1={PAGE_MARGIN} y1="0" x2={PAGE_MARGIN} y2={height} stroke={colour} strokeWidth="0.9" />
    );
  }
  return (
    <>
      <defs>
        {kind === "lined" ? (
          <pattern id={patternId} width={width} height={LINE_SPACING} patternUnits="userSpaceOnUse">
            <line x1="0" y1={LINE_SPACING} x2={width} y2={LINE_SPACING} stroke={colour} strokeWidth="0.6" />
          </pattern>
        ) : null}
        {kind === "grid" ? (
          <pattern id={patternId} width={GRID_SPACING} height={GRID_SPACING} patternUnits="userSpaceOnUse">
            <path
              d={`M ${GRID_SPACING} 0 L 0 0 0 ${GRID_SPACING}`}
              fill="none"
              stroke={colour}
              strokeWidth="0.6"
            />
          </pattern>
        ) : null}
        {kind === "dots" ? (
          <pattern id={patternId} width={GRID_SPACING} height={GRID_SPACING} patternUnits="userSpaceOnUse">
            <circle cx="0.9" cy="0.9" r="0.9" fill={colour} />
          </pattern>
        ) : null}
        {kind === "stave" ? (
          <pattern id={patternId} width={width} height={91} patternUnits="userSpaceOnUse">
            {[0, 9, 18, 27, 36].map((y) => (
              <line
                key={y}
                x1={30}
                y1={y + 9}
                x2={width - 30}
                y2={y + 9}
                stroke={colour}
                strokeWidth="0.6"
              />
            ))}
          </pattern>
        ) : null}
      </defs>
      <rect width={width} height={height} fill={`url(#${patternId})`} />
      <line x1={PAGE_MARGIN} y1="0" x2={PAGE_MARGIN} y2={height} stroke={colour} strokeWidth="0.9" />
    </>
  );
}
