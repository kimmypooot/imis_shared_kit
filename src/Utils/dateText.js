/**
 * Reads what someone typed into a DatePicker, strictly: text that isn't a real
 * date, month or time (a 13th month, 31 February, 25:00) gives `null`, never a
 * nearby value. Each parser returns a Date (local time) or null.
 */

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

const monthFromName = (name) => {
    const key = name.toLowerCase().replace(/\.$/, '');
    if (key.length < 3) return -1;
    const index = MONTHS.findIndex((month) => month === key || (key.length <= 4 && month.startsWith(key)));
    return index;
};

/** A calendar date that really exists, or null (31 February is not February 31). */
const realDate = (year, month, day) => {
    const date = new Date(year, month - 1, day);
    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day && year >= 1000 ? date : null;
};

/** "2026-12-04", "12/04/2026", "Dec 4, 2026", "December 4 2026". */
export const parseDateText = (text) => {
    const value = String(text ?? '').trim();
    let match = value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (match) return realDate(+match[1], +match[2], +match[3]);

    match = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (match) return realDate(+match[3], +match[1], +match[2]);

    match = value.match(/^([A-Za-z]{3,9})\.?\s+(\d{1,2}),?\s+(\d{4})$/);
    if (match) {
        const month = monthFromName(match[1]);
        return month < 0 ? null : realDate(+match[3], month + 1, +match[2]);
    }

    return null;
};

/** "2026-12", "12/2026", "December 2026", "Dec 2026". The first of the month. */
export const parseMonthText = (text) => {
    const value = String(text ?? '').trim();
    let match = value.match(/^(\d{4})-(\d{1,2})$/);
    if (match) return realDate(+match[1], +match[2], 1);

    match = value.match(/^(\d{1,2})\/(\d{4})$/);
    if (match) return realDate(+match[2], +match[1], 1);

    match = value.match(/^([A-Za-z]{3,9})\.?\s+(\d{4})$/);
    if (match) {
        const month = monthFromName(match[1]);
        return month < 0 ? null : realDate(+match[2], month + 1, 1);
    }

    return null;
};

/** "8:30 AM", "8:30am", "8 AM", "14:05", "08:30". Today's date at that time. */
export const parseTimeText = (text) => {
    const value = String(text ?? '').trim();
    const match = value.match(/^(\d{1,2})(?::(\d{2}))?\s*([AaPp])\.?[Mm]?\.?$/) ?? value.match(/^(\d{1,2}):(\d{2})()$/);
    if (!match) return null;

    let hours = +match[1];
    const minutes = match[2] === undefined ? 0 : +match[2];
    const meridiem = match[3].toLowerCase();

    if (minutes > 59) return null;
    if (meridiem) {
        if (hours < 1 || hours > 12) return null;
        hours = (hours % 12) + (meridiem === 'p' ? 12 : 0);
    } else if (hours > 23) {
        return null;
    }

    const date = new Date();
    date.setHours(hours, minutes, 0, 0);
    return date;
};

/** A date, then a time: "Dec 4, 2026 8:30 AM", "2026-12-04 08:30", "2026-12-04T08:30". */
export const parseDateTimeText = (text) => {
    const value = String(text ?? '').trim();
    const match = value.match(/^(.+?)[\sT,]+(\d{1,2}(?::\d{2})?\s*(?:[AaPp]\.?[Mm]\.?)?)$/);
    if (!match) return null;

    const day = parseDateText(match[1]);
    const time = parseTimeText(match[2]);
    if (!day || !time) return null;

    day.setHours(time.getHours(), time.getMinutes(), 0, 0);
    return day;
};

const pad = (number) => String(number).padStart(2, '0');

/** A Date as the string a field of this kind holds: yyyy-MM-dd, yyyy-MM, HH:mm or yyyy-MM-ddTHH:mm. */
export const formatModelValue = (date, type) => {
    const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;

    return { month: day.slice(0, 7), time, 'datetime-local': `${day}T${time}` }[type] ?? day;
};
