import type { Competition } from "./types";

/**
 * Competition deadlines are displayed as Vietnamese calendar dates. A date-only
 * deadline closes at the end of that day in Vietnam (UTC+07:00), so the result
 * does not depend on the timezone of the server or browser.
 */
export function parseCompetitionDeadline(value: string): number | null {
  const trimmed = value.trim();
  const vietnameseDate = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);
  if (vietnameseDate) {
    const [, day, month, year] = vietnameseDate;
    const date = new Date(
      Date.UTC(Number(year), Number(month) - 1, Number(day) + 1, 0, 0, 0, 0) -
        1
    );
    if (
      date.getUTCFullYear() !== Number(year) ||
      date.getUTCMonth() !== Number(month) - 1 ||
      date.getUTCDate() !== Number(day)
    ) {
      return null;
    }
    return date.getTime() - 7 * 60 * 60 * 1000;
  }

  const isoDate = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoDate) {
    const [, year, month, day] = isoDate;
    const date = new Date(
      Date.UTC(Number(year), Number(month) - 1, Number(day) + 1, 0, 0, 0, 0) -
        1
    );
    if (
      date.getUTCFullYear() !== Number(year) ||
      date.getUTCMonth() !== Number(month) - 1 ||
      date.getUTCDate() !== Number(day)
    ) {
      return null;
    }
    return date.getTime() - 7 * 60 * 60 * 1000;
  }

  const timestamp = Date.parse(trimmed);
  return Number.isFinite(timestamp) ? timestamp : null;
}

export function isCompetitionDeadlinePassed(
  competition: Pick<Competition, "deadline">,
  now = Date.now()
): boolean {
  const deadline = parseCompetitionDeadline(competition.deadline);
  return deadline !== null && now > deadline;
}
