import test from 'node:test';
import assert from 'node:assert/strict';
import { getTodayDate, getOffsetDate } from '../src/utils/appData.js';

test('dates are Pakistan dates whatever the device timezone is', (t) => {
  // 26 Dec 12:30 am in Pakistan; still 25 Dec in UTC and the US.
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-25T19:30:00Z') });
  for (const tz of ['America/Los_Angeles', 'America/New_York', 'UTC', 'Asia/Karachi']) {
    process.env.TZ = tz;
    assert.equal(getTodayDate(), '2026-12-26', tz);
    assert.equal(getOffsetDate(-30), '2026-11-26', tz);
    assert.equal(getOffsetDate(5), '2026-12-31', tz);
  }
});
