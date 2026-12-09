// Where each job sits on the Experience page's line. Kept free of imports so
// it can be tested with `node --test`.
//
// On a wide screen the jobs take turns either side of the line, and each tile
// is two rows tall, so the next one starts half a tile lower and the dots
// come out evenly spaced. An open card gets a row of its own across both
// sides. On a narrow screen every job has a row of its own.
//
// The line is one piece, from the first dot to the last, under the tiles. An
// open card covers it, so it seems to run into the card's top and out of its
// bottom. Being one piece, it never breaks while the tiles move.

// One row, in px, and how far down a tile its dot is. Match globals.css
export const ROW = 96;
const DOT = 37;
// Below an open card on a wide screen, and between rows on a narrow one
const BELOW_CARD = 24;
const GAP = 16;

// A mark from my education sits on the line above a job (see career.ts). On
// a wide screen the one above the first job is 36px above it, in the 56px
// the list leaves at its top, and any other is 18px above its tile, in the
// row's empty half. An open card with a marked job under it keeps 64px below
// it, so the mark fits between them. On a narrow screen a marked tile gets
// 48px more above it, and its mark sits 36px above the tile
export const MARK = {
  lead: 36,
  leadSpace: 56,
  wide: 18,
  belowCard: 64,
  narrow: 36,
  narrowSpace: 48,
};

export type Place = {
  // The grid row the job starts on (wide screens only)
  row: number;
  side: "left" | "right";
};

// The rows the line spans, and how far past their top and short of their
// bottom it starts and ends, in px (negative runs past the edge)
export type Span = { rows: string; top: number; bottom: number };

export function timeline(
  count: number,
  open: number | null,
  marks: number[] = [],
): {
  places: Place[];
  rows: string;
  below: number;
  line: { wide: Span; narrow: Span } | null;
} {
  const at = open !== null && open >= 0 && open < count ? open : null;
  const cardRow = at === null ? 0 : at === 0 ? 1 : at + 2;
  const places = Array.from({ length: count }, (_, index): Place => ({
    row:
      at === null || index < at
        ? index + 1
        : index === at
          ? cardRow
          : cardRow + index - at,
    side: index % 2 === 0 ? "left" : "right",
  }));
  const rows =
    at === null
      ? ""
      : cardRow === 1
        ? "auto"
        : `repeat(${cardRow - 1}, ${ROW}px) auto`;
  const below =
    at !== null && marks.includes(at + 1) ? MARK.belowCard : BELOW_CARD;
  if (count < 2) return { places, rows, below, line: null };

  // Starts at the mark above the first job, or else at the first dot, or at
  // the bottom of the first job's open card
  const lead = marks.includes(0);
  const first = at === 0 && !lead;
  // Ends at the last dot, or at the top of the last job's open card
  const last = at === count - 1;
  const lastRow = places[count - 1].row;
  const lastSpace = marks.includes(count - 1) ? MARK.narrowSpace : 0;
  return {
    places,
    rows,
    below,
    line: {
      wide: {
        rows: `${first ? 2 : 1} / ${last ? cardRow : lastRow + 1}`,
        top: lead ? -MARK.lead : first ? -below : DOT,
        bottom: last ? 0 : ROW - DOT,
      },
      narrow: {
        rows: `${first ? 2 : 1} / ${count}`,
        top: lead ? MARK.narrowSpace - MARK.narrow : first ? -GAP : DOT,
        bottom: -(GAP + lastSpace + (last ? 0 : DOT)),
      },
    },
  };
}
