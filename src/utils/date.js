const DHAKA_TZ = 'Asia/Dhaka';

const dateTimeFormatters = {
  en: new Intl.DateTimeFormat('en-GB', {
    timeZone: DHAKA_TZ,
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }),
  bn: new Intl.DateTimeFormat('bn-BD', {
    timeZone: DHAKA_TZ,
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }),
};

const dateFormatters = {
  en: new Intl.DateTimeFormat('en-GB', {
    timeZone: DHAKA_TZ,
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  }),
  bn: new Intl.DateTimeFormat('bn-BD', {
    timeZone: DHAKA_TZ,
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  }),
};

/**
 * @param {string | null | undefined} [iso]
 * @param {'en' | 'bn'} [lang]
 * @returns {string}
 */
export function formatDhakaDateTime(iso, lang = 'en') {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return dateTimeFormatters[lang].format(date);
}

/**
 * @param {string | null | undefined} [iso]
 * @param {'en' | 'bn'} [lang]
 * @returns {string}
 */
export function formatDhakaDate(iso, lang = 'en') {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return dateFormatters[lang].format(date);
}
