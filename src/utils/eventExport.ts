import type { CalendarEvent } from '../types';

/** Newest starts first, with missing or invalid dates at the end. */
export function descendingEvents(events: CalendarEvent[]): CalendarEvent[] {
  const timestamp = (event: CalendarEvent) => {
    const value = event.start ? Date.parse(event.start) : NaN;
    return Number.isFinite(value) ? value : -Infinity;
  };
  return [...events].sort((left, right) => {
    const a = timestamp(left), b = timestamp(right);
    return a === b ? 0 : a > b ? -1 : 1;
  });
}

export function eventsCsv(events: CalendarEvent[], projectName: string): string {
  const cell = (value: string | number) => {
    let text = String(value);
    // Keep spreadsheet applications from interpreting calendar text as formulas.
    if (/^\s*[=+@-]/.test(text) || /^[\t\r\n]/.test(text)) text = `'${text}`;
    return `"${text.replaceAll('"', '""')}"`;
  };
  const rows = [
    ['Project', 'Event', 'Start (ISO 8601)', 'End (ISO 8601)', 'Duration (minutes)', 'Duration (hours)', 'All day', 'Location', 'Description'],
    ...descendingEvents(events).map(event => {
      const minutes = !event.isAllDay && event.durationMinutes !== null && Number.isFinite(event.durationMinutes) && event.durationMinutes >= 0 ? event.durationMinutes : '';
      return [projectName, event.title, event.start ?? '', event.end ?? '', minutes, typeof minutes === 'number' ? minutes / 60 : '', event.isAllDay ? 'Yes' : 'No', event.location, event.description];
    }),
  ];
  return '\uFEFF' + rows.map(row => row.map(cell).join(',')).join('\r\n') + '\r\n';
}
