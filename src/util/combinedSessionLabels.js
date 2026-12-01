const moment = require('moment-timezone');

const formatSession = (session, data) => {
  if (!session.start || !session.end) return null;
  const schedule = data.schedule || {};
  const daily = schedule.unit === 'daily' || (!schedule.unit &&
    (data.isDaily || ['pricePerDay', 'pricePerWeek', 'pricePerMonth'].includes(data.type)));
  const zone = daily ? 'UTC' : schedule.timeZone || 'UTC';
  if (!moment.tz.zone(zone)) return null;
  const start = moment(session.start, moment.ISO_8601, true).tz(zone).locale('en');
  const end = moment(session.end, moment.ISO_8601, true).tz(zone).locale('en');
  if (!start.isValid() || !end.isValid() || !end.isAfter(start)) return null;
  if (daily) {
    const last = end.clone().subtract(1, 'day');
    return start.isSame(last, 'day') ? start.format('ddd D MMM YYYY')
      : `${start.format('ddd D MMM YYYY')} – ${last.format('ddd D MMM YYYY')}`;
  }
  const finish = start.isSame(end, 'day') ? end.format('HH:mm') : end.format('ddd D MMM YYYY, HH:mm');
  return `${start.format('ddd D MMM YYYY, HH:mm')}–${finish} (${zone})`;
};

// Stored intervals are authoritative. Older transactions can contain only labels.
const combinedSessionLabels = (data = {}) => {
  if (Array.isArray(data.sessions) && data.sessions.length) {
    const labels = data.sessions.map(session => session && formatSession(session, data));
    if (labels.every(Boolean)) return labels.map(label => ({ label }));
  }
  return (Array.isArray(data.sessionLabels) ? data.sessionLabels : [])
    .filter(session => session && typeof session.label === 'string' && session.label.trim())
    .map(({ label }) => {
      const raw = label.match(/^(\d{4}-\d{2}-\d{2}T\S+)\s+–\s+(\d{4}-\d{2}-\d{2}T\S+)$/);
      const formatted = raw && formatSession({ start: raw[1], end: raw[2] }, data);
      return { label: formatted || label };
    });
};

module.exports = { combinedSessionLabels };
