// Reading what the CV's PDF says about itself. Kept free of imports so it
// can be tested with `node --test`.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// A PDF date, like "D:20260507063444Z", as "May 2026". Nothing for one it
// can't read
export function pdfDate(raw: string | undefined): string | null {
  const found = /^(?:D:)?(\d{4})(\d{2})/.exec(raw ?? "");
  const name = found ? MONTHS[Number(found[2]) - 1] : undefined;
  return found && name ? `${name} ${found[1]}` : null;
}
