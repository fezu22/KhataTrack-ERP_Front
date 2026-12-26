// Business activity dates always use Pakistan time, independent of device timezone.
export const pakistanDateKey = (value = new Date()) => {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
};

export const activityTimestamp = (record) => {
  if (record.createdAt && Number.isFinite(Date.parse(record.createdAt))) return record.createdAt;
  // Legacy activities were created with uid('act'): base36 Date.now + random suffix.
  const match = /^act_([a-z0-9]+)_[a-z0-9]+$/.exec(record.id || '');
  if (!match) return null;
  const millis = parseInt(match[1], 36);
  if (!Number.isFinite(millis) || millis < Date.UTC(2020, 0, 1) || millis > Date.UTC(2100, 0, 1)) return null;
  return new Date(millis).toISOString();
};

export const formatActivityTime = (record) => {
  const stamp = activityTimestamp(record);
  if (!stamp) return 'Time not recorded';
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }).format(new Date(stamp)) + ' PKT';
};

export const activityDay = (record) => {
  const stamp = activityTimestamp(record);
  return stamp ? pakistanDateKey(stamp) : record.date || '';
};
