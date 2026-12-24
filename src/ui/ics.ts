/** A week of daily refill reminders, in the phone's own local time. */
export function refillCalendar(times: string[], startDay: string, place: string): string {
  const day = startDay.replaceAll('-', '');
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  const text = (s: string) => s.replace(/[\\;,]/g, (c) => '\\' + c).replace(/\n/g, ' ');
  const events = times.flatMap((t) => {
    const at = `${day}T${t.replace(':', '')}00`;
    return ['BEGIN:VEVENT', `UID:claykeep-${at}@claykeep`, `DTSTAMP:${stamp}`, `DTSTART:${at}`, 'DURATION:PT10M',
      'RRULE:FREQ=DAILY;COUNT=7', 'SUMMARY:Water the clay pot',
      `DESCRIPTION:${text(`Pour water into the sand until it is wet. Dampen the cloth. ${place}`)}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Water the clay pot', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'];
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Claykeep//EN', ...events, 'END:VCALENDAR', ''].join('\r\n');
}
