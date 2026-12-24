import type { SessionApiX } from '#common/types/front/session/session-api-x';

export type HistorySessionGroup = {
  title: string;
  sessions: SessionApiX[];
};

export function groupSessionsByDate(item: {
  sessions: SessionApiX[];
}): HistorySessionGroup[] {
  let { sessions } = item;

  let cutoff: Date = new Date();

  cutoff.setHours(0, 0, 0, 0);
  cutoff.setDate(cutoff.getDate() - 6);

  let weekday: Intl.DateTimeFormat = new Intl.DateTimeFormat('en-US', {
    weekday: 'long'
  });

  let date: Intl.DateTimeFormat = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  let groups: HistorySessionGroup[] = [];

  sessions.forEach(session => {
    let title: string =
      session.lastActivityTs >= cutoff.getTime()
        ? weekday.format(session.lastActivityTs)
        : date.format(session.lastActivityTs);

    let group: HistorySessionGroup = groups.at(-1);

    if (group?.title === title) {
      group.sessions.push(session);
    } else {
      groups.push({ title: title, sessions: [session] });
    }
  });

  return groups;
}
