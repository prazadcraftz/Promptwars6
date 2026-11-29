export interface CalendarInput {
  readonly windowStartIso: string;
  readonly windowEndIso: string;
  readonly nowIso: string;
  readonly utcOffsetSeconds?: number;
  readonly locationName: string;
  readonly summary: string;
  readonly description: string;
}

export interface CalendarReminder {
  readonly startIso: string;
  readonly endIso: string;
  readonly isNextDayRollover: boolean;
  readonly googleCalendarUrl: string;
  readonly icsContent: string;
}

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const LOCAL_STAMP_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::\d{2})?$/;

function formatIcsUtc(ms: number): string {
  return new Date(ms).toISOString().replaceAll('-', '').replaceAll(':', '').slice(0, 15) + 'Z';
}

function escapeIcsText(text: string): string {
  return text.replaceAll('\\', '\\\\').replaceAll(';', '\\;').replaceAll(',', '\\,').replaceAll('\n', '\\n');
}

function parseTimestampMs(raw: string, utcOffsetSeconds: number): number {
  const m = LOCAL_STAMP_RE.exec(raw);
  if (m === null) return Date.parse(raw);
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5])) - utcOffsetSeconds * 1000;
}

function resolveWindowMs(startIso: string, endIso: string, nowIso: string, utcOffsetSeconds: number): {
  nowMs: number;
  startMs: number;
  endMs: number;
  isNextDayRollover: boolean;
} {
  const parsedNow = Date.parse(nowIso);
  const nowMs = Number.isFinite(parsedNow) ? parsedNow : Date.now();
  const parsedStart = parseTimestampMs(startIso, utcOffsetSeconds);
  const parsedEnd = parseTimestampMs(endIso, utcOffsetSeconds);
  const baseStart = Number.isFinite(parsedStart) ? parsedStart : nowMs + 3600_000;
  const baseEnd = Number.isFinite(parsedEnd) && parsedEnd > baseStart ? parsedEnd : baseStart + 7200_000;

  if (baseStart <= nowMs) {
    return { nowMs, startMs: baseStart + ONE_DAY_MS, endMs: baseEnd + ONE_DAY_MS, isNextDayRollover: true };
  }
  return { nowMs, startMs: baseStart, endMs: baseEnd, isNextDayRollover: false };
}

function buildIcsContent(input: CalendarInput, dtStart: string, dtEnd: string, stamp: string): string {
  const uid = `vayulens-${dtStart}@vayu.local`;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//VayuLens//Urban Air Quality Assistant//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${escapeIcsText(input.summary)}`,
    `DESCRIPTION:${escapeIcsText(input.description)}`,
    `LOCATION:${escapeIcsText(input.locationName)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return `${lines.join('\r\n')}\r\n`;
}

export function buildWindowReminder(input: CalendarInput): CalendarReminder {
  const { nowMs, startMs, endMs, isNextDayRollover } = resolveWindowMs(
    input.windowStartIso,
    input.windowEndIso,
    input.nowIso,
    input.utcOffsetSeconds ?? 0,
  );
  const dtStart = formatIcsUtc(startMs);
  const dtEnd = formatIcsUtc(endMs);
  const googleParams = new URLSearchParams({
    action: 'TEMPLATE',
    text: input.summary,
    dates: `${dtStart}/${dtEnd}`,
    details: input.description,
    location: input.locationName,
  });

  return {
    startIso: new Date(startMs).toISOString(),
    endIso: new Date(endMs).toISOString(),
    isNextDayRollover,
    googleCalendarUrl: `https://calendar.google.com/calendar/render?${googleParams.toString()}`,
    icsContent: buildIcsContent(input, dtStart, dtEnd, formatIcsUtc(nowMs)),
  };
}
