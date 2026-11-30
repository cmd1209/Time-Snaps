import { useMemo } from 'react';
import { Download } from 'lucide-react';
import type { CalendarEvent } from '../types';
import { descendingEvents, eventsCsv } from '../utils/eventExport';
import { formatDateTime, formatMinutes } from '../utils/format';

interface Props {
  name: string;
  events: CalendarEvent[];
  loading: boolean;
  failed: boolean;
}

export function ProjectEvents({ name, events, loading, failed }: Props) {
  const sorted = useMemo(() => descendingEvents(events), [events]);

  function download() {
    const url = URL.createObjectURL(new Blob([eventsCsv(sorted, name)], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${name.replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-+|-+$/g, '') || 'project'}-events.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <section className="card min-w-0 p-5 sm:p-6" aria-labelledby="project-events-heading" aria-busy={loading}>
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 id="project-events-heading" className="m-0 text-lg font-medium">Events for {name}</h2>
        <p className="mb-0 mt-1 text-xs text-muted">Newest first · All dates · Times use your local time zone.</p>
      </div>
      <button type="button" className="secondary-button flex items-center gap-2 text-sm" disabled={loading || failed || sorted.length === 0} onClick={download}><Download size={16} aria-hidden="true" />Export CSV</button>
    </div>
    {loading ? <p role="status" className="text-sm text-muted">Loading calendar events…</p> : failed ? <p role="alert" className="text-sm text-error">Events are unavailable. Use Refresh to retry before exporting.</p> : sorted.length === 0 ? <p className="text-sm text-muted">No events in this calendar.</p> : <>
      <p className="text-xs text-muted">{sorted.length} {sorted.length === 1 ? 'event' : 'events'}. Export includes event details and durations for {name}.</p>
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={`Events for ${name}, newest first`}>
        <table className="w-full min-w-[580px] border-collapse text-left text-sm">
          <caption className="sr-only">{name} events in descending start date order</caption>
          <thead><tr className="border-0 border-b border-solid border-line">
            {['Event', 'Start ↓', 'End', 'Duration'].map(label => <th key={label} scope="col" aria-sort={label === 'Start ↓' ? 'descending' : undefined} className="px-3 py-3 font-medium">{label}</th>)}
          </tr></thead>
          <tbody>{sorted.map((event, index) => <tr key={`${event.uid}-${event.start}-${index}`} className="border-0 border-b border-solid border-line align-top">
            <th scope="row" className="max-w-sm px-3 py-3 font-normal [overflow-wrap:anywhere]">
              {event.title}
              {(event.location || event.description) && <details className="mt-2 text-xs text-muted"><summary className="cursor-pointer">Event details</summary>{event.location && <p>{event.location}</p>}{event.description && <p className="whitespace-pre-wrap">{event.description}</p>}</details>}
            </th>
            <td className="px-3 py-3">{formatDateTime(event.start)}{event.isAllDay && <span className="mt-1 block text-xs text-muted">All day</span>}</td>
            <td className="px-3 py-3">{formatDateTime(event.end)}</td>
            <td className="whitespace-nowrap px-3 py-3">{event.isAllDay ? 'All day' : formatMinutes(event.durationMinutes)}</td>
          </tr>)}</tbody>
        </table>
      </div>
    </>}
  </section>;
}
