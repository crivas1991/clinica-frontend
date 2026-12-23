import type { KeyboardEvent } from "react";

import {
  STATUS_META,
  SURFACE_LABELS,
  type MarkType,
  type Status,
  type Surface,
} from "../types";

/** Where each surface is drawn on the square, for a given tooth (FDI quadrant). */
function surfaceLayout(
  tooth: number,
): Record<"top" | "bottom" | "left" | "right" | "center", Surface> {
  const quadrant = Math.floor(tooth / 10);
  const upper = [1, 2, 5, 6].includes(quadrant);
  // Patient's right side (quadrants 1, 4, 5, 8) is drawn on the viewer's left: the midline is on the right.
  const rightSide = [1, 4, 5, 8].includes(quadrant);
  return {
    top: upper ? "vestibular" : "lingual",
    bottom: upper ? "lingual" : "vestibular",
    left: rightSide ? "distal" : "mesial",
    right: rightSide ? "mesial" : "distal",
    center: "occlusal",
  };
}

const SHAPES = {
  top: "0,0 40,0 28,12 12,12",
  bottom: "0,40 40,40 28,28 12,28",
  left: "0,0 12,12 12,28 0,40",
  right: "40,0 28,12 28,28 40,40",
  center: "12,12 28,12 28,28 12,28",
} as const;

type Props = {
  tooth: number;
  /** Status painted on each surface ("Arreglo"). */
  surfaces: Partial<Record<Surface, Status>>;
  /** Whole-tooth mark (extraction, prosthesis, crown). */
  whole?: { type: MarkType; status: Status };
  numberBelow?: boolean;
  onSurface?: (surface: Surface) => void;
};

export function Tooth({
  tooth,
  surfaces,
  whole,
  numberBelow = false,
  onSurface,
}: Props) {
  const layout = surfaceLayout(tooth);
  const symbolColor = whole ? STATUS_META[whole.status].color : undefined;

  const keyHandler =
    (surface: Surface) => (event: KeyboardEvent<SVGPolygonElement>) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onSurface?.(surface);
      }
    };

  const label = (
    <span className="text-[11px] font-medium leading-none text-slate-600 tabular-nums">
      {tooth}
    </span>
  );

  return (
    <div className="flex flex-col items-center gap-1">
      {!numberBelow && label}
      <svg
        viewBox="-3 -3 46 46"
        className="size-9 sm:size-10"
        role="group"
        aria-label={`Diente ${tooth}`}
      >
        {(Object.keys(SHAPES) as (keyof typeof SHAPES)[]).map((position) => {
          const surface = layout[position];
          const status = surfaces[surface];
          return (
            <polygon
              key={position}
              points={SHAPES[position]}
              fill={status ? STATUS_META[status].color : "#ffffff"}
              stroke="#475569"
              strokeWidth={1}
              className={
                onSurface
                  ? "cursor-pointer outline-none hover:opacity-80 focus-visible:stroke-[3] focus-visible:[stroke:#0f172a]"
                  : undefined
              }
              {...(onSurface
                ? {
                    role: "button",
                    tabIndex: 0,
                    "aria-label": `Diente ${tooth}, ${SURFACE_LABELS[surface]}${status ? `: ${STATUS_META[status].label}` : ""}`,
                    onClick: () => onSurface(surface),
                    onKeyDown: keyHandler(surface),
                  }
                : {})}
            >
              <title>{`${SURFACE_LABELS[surface]}${status ? ` · ${STATUS_META[status].label}` : ""}`}</title>
            </polygon>
          );
        })}

        {whole && (
          <g
            stroke={symbolColor}
            fill="none"
            strokeWidth={3.5}
            strokeLinecap="round"
            pointerEvents="none"
          >
            {whole.type === "extraction" && (
              <>
                <line x1={2} y1={2} x2={38} y2={38} />
                <line x1={38} y1={2} x2={2} y2={38} />
              </>
            )}
            {whole.type === "fixed_prosthesis" && (
              <rect x={-1.5} y={-1.5} width={43} height={43} />
            )}
            {whole.type === "removable_prosthesis" && (
              <>
                <line x1={-2} y1={15} x2={42} y2={15} />
                <line x1={-2} y1={25} x2={42} y2={25} />
              </>
            )}
            {whole.type === "crown" && <circle cx={20} cy={20} r={20} />}
          </g>
        )}
      </svg>
      {numberBelow && label}
    </div>
  );
}
