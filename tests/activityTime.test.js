import test from 'node:test';
import assert from 'node:assert/strict';
import { activityTimestamp, activityDay, formatActivityTime, pakistanDateKey } from '../src/utils/activityTime.js';

test('Pakistan midnight uses the next day even for a backdated transaction', () => {
  const record = { createdAt: '2026-12-23T19:30:00.000Z', date: '2026-12-20' };
  assert.equal(activityDay(record), '2026-12-24');
  assert.match(formatActivityTime(record), /12:30:00 am PKT/);
  assert.equal(pakistanDateKey('2026-12-23T18:59:59Z'), '2026-12-23');
});

test('legacy activity IDs preserve their original recording time', () => {
  const stamp = Date.parse('2026-12-23T19:30:01Z');
  const record = { id: 'act_' + stamp.toString(36) + '_abc12', date: '2027-03-10' };
  assert.equal(activityTimestamp(record), '2026-12-23T19:30:01.000Z');
  assert.equal(activityDay(record), '2026-12-24');
});

test('unknown timestamps are not fabricated from transaction dates', () => {
  for (const id of ['act-1', 'act_bad_abc', 'le_my0gq69v_abc']) {
    assert.equal(activityTimestamp({ id }), null);
    assert.equal(formatActivityTime({ id }), 'Time not recorded');
  }
  assert.equal(activityDay({ date: '2026-12-20' }), '2026-12-20');
});

test('explicit timestamp wins over legacy ID', () => {
  assert.equal(activityTimestamp({ createdAt: '2026-12-24T15:00:00Z', id: 'act_my0gq69v_abc' }), '2026-12-24T15:00:00Z');
});
