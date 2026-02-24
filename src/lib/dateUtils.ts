export function getWeekBoundsLocal(reference = new Date()) {
  const now = new Date(reference);
  const day = now.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;

  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() + mondayOffset);
  weekStart.setHours(0, 0, 0, 0);

  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  weekEnd.setHours(23, 59, 59, 999);

  return {
    weekStart,
    weekEnd,
    weekStartMs: weekStart.getTime(),
    weekEndMs: weekEnd.getTime(),
  };
}

export function formatDateDisplay(date: Date) {
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export function toHours(durationMs: number) {
  return durationMs / 1000 / 60 / 60;
}

export function roundHours(hours: number) {
  return Math.round(hours * 100) / 100;
}

export function formatHours(hours: number) {
  return roundHours(hours).toFixed(2);
}
