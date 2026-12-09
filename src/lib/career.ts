// How long each job ran, and where my education meets the Experience page's
// line. Kept free of imports so it can be tested with `node --test`.

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

// A date like "Jul 2025" as a count of months, or null for "Present" or
// anything else. A note after it, like "(Expected)", is ignored
export function month(date: string): number | null {
  const found = /^(\w{3}) (\d{4})/.exec(date);
  const index = found ? MONTHS.indexOf(found[1]) : -1;
  return found && index !== -1 ? Number(found[2]) * 12 + index : null;
}

const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

// "1 yr 2 mos", counting both the first and the last month. None for a job
// that's still going: the page is built ahead of time, so it can't keep count
export function duration(start: string, end: string): string | null {
  const from = month(start);
  const to = month(end);
  if (from === null || to === null || to < from) return null;
  const total = to - from + 1;
  const years = Math.floor(total / 12);
  const months = total % 12;
  return [years && plural(years, "yr"), months && plural(months, "mo")]
    .filter(Boolean)
    .join(" ");
}

export type Mark = {
  // The job it sits above, newest first
  at: number;
  kind: "now" | "graduated";
  title: string;
  place: string;
  // When it started (now) or ended (graduated)
  date: string;
};

const short = (title: string) =>
  title
    .replace(/^Master of Science in /, "MSc in ")
    .replace(/^Bachelor of Science in /, "BSc in ");

// The degree I'm doing now (its end date says "(Expected)") goes above the
// newest job. A finished one goes above the first job I started on or before
// the month it ended, and only if it ended after my first job began: school
// before any work has no place on this line. One mark above a job at most,
// the one I'm doing now first
export function marks(
  jobs: { dates: string[] }[],
  education: {
    title: string;
    location: string;
    startDate: string;
    endDate: string;
  }[],
): Mark[] {
  const starts = jobs.map((job) => month(job.dates[0]));
  const firstJob = Math.min(
    ...starts.filter((start): start is number => start !== null),
  );
  const out: Mark[] = [];
  const add = (mark: Mark) => {
    if (!out.some((other) => other.at === mark.at)) out.push(mark);
  };
  const place = (location: string) => location.split(",")[0].trim();

  const now = education.find((item) => item.endDate.includes("(Expected)"));
  if (now && jobs.length)
    add({
      at: 0,
      kind: "now",
      title: short(now.title),
      place: place(now.location),
      date: now.startDate,
    });
  for (const item of education) {
    if (item === now) continue;
    const ended = month(item.endDate);
    if (ended === null || ended < firstJob) continue;
    const at = starts.findIndex((start) => start !== null && start <= ended);
    if (at === -1) continue;
    add({
      at,
      kind: "graduated",
      title: short(item.title),
      place: place(item.location),
      date: item.endDate,
    });
  }
  return out.sort((a, b) => a.at - b.at);
}
