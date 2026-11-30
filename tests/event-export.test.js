import test from 'node:test';
import assert from 'node:assert/strict';
import { descendingEvents, eventsCsv } from '../src/utils/eventExport.ts';

const event = (uid, start, overrides = {}) => ({ uid, start, end: null, title: uid, calendarName: 'Feed name', sourceUrl: '', description: '', location: '', durationMinutes: 90, isAllDay: false, ...overrides });

test('events sort newest first by timestamp, retaining undated entries last without mutating input', () => {
  const events = [event('missing', null), event('earlier', '2026-11-30T12:00:00+02:00'), event('invalid', 'invalid'), event('later', '2026-11-30T11:00:00Z')];
  assert.deepEqual(descendingEvents(events).map(item => item.uid), ['later', 'earlier', 'missing', 'invalid']);
  assert.equal(events[0].uid, 'missing');
  assert.deepEqual(descendingEvents([]), []);
});

test('CSV uses selected project name, descending rows, precise durations and escaped multiline text', () => {
  const csv = eventsCsv([
    event('older', '2026-01-01T12:00:00Z'),
    event('Meeting, "review"', '2026-11-30T12:00:00Z', { description: 'First line\nSecond line', location: 'Berlin' }),
  ], 'Client project');
  assert.ok(csv.startsWith('\uFEFF"Project","Event"'));
  assert.ok(csv.indexOf('Meeting, ""review""') < csv.indexOf('older'));
  assert.ok(csv.includes('"Client project","Meeting, ""review"""'));
  assert.ok(csv.includes('"90","1.5","No","Berlin","First line\nSecond line"'));
  assert.ok(csv.endsWith('\r\n'));
});

test('CSV keeps all-day and unknown durations blank and neutralizes spreadsheet formulas', () => {
  const csv = eventsCsv([
    event('=1+1', null, { isAllDay: true, durationMinutes: 1440, description: '  @SUM(A1)' }),
    event('unknown', null, { durationMinutes: null, location: '\t=1' }),
  ], '+Project');
  assert.ok(csv.includes('"\'+Project","\'=1+1","","","","","Yes"'));
  assert.ok(csv.includes('"\'  @SUM(A1)"'));
  assert.ok(csv.includes('"\'\t=1"'));
  assert.equal(csv.includes('1440'), false);
});
