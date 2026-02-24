import type { ClickUpTask, ClickUpUser, WeeklyDashboardData } from '../../shared/types';
import { formatDateDisplay, roundHours, toHours } from './dateUtils';

const MOCK_ENTRIES_KEY = 'clickup-time-tracker-mock-entries';

export interface MockTimeEntry {
  id: string;
  taskId: string;
  taskName: string;
  description: string;
  startMs: number;
  durationMs: number;
}

export const MOCK_USER: ClickUpUser = {
  id: 999001,
  username: 'Mock Engineer',
  email: 'mock@example.com',
};

export const MOCK_TASKS: ClickUpTask[] = [
  {
    id: 'mock-1',
    name: 'Refine onboarding flow for enterprise users',
    status: { status: 'In Progress' },
    url: 'https://app.clickup.com/',
    tags: [{ name: 'Client: Arbutus Labs' }],
  },
  {
    id: 'mock-2',
    name: 'Prepare API reliability report and internal QA notes',
    status: { status: 'Internal Review' },
    url: 'https://app.clickup.com/',
    tags: [{ name: 'Operations' }],
    custom_fields: [{ name: 'Client', value: 'Hearthstone Studio' }],
  },
  {
    id: 'mock-3',
    name: 'Scope technical debt sprint for dashboard widgets',
    status: { status: 'Queued' },
    url: 'https://app.clickup.com/',
  },
];

export function getMockTasks(statuses: string[]) {
  const allowed = new Set(statuses.map((s) => s.trim().toLowerCase()));
  return MOCK_TASKS.filter((task) => {
    if (allowed.size === 0) return true;
    const status = (task.status?.status ?? '').trim().toLowerCase();
    return allowed.has(status);
  });
}

export function getMockEntries() {
  const raw = localStorage.getItem(MOCK_ENTRIES_KEY);
  if (!raw) {
    return [] as MockTimeEntry[];
  }

  try {
    const parsed = JSON.parse(raw) as MockTimeEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function addMockEntry(entry: Omit<MockTimeEntry, 'id'>) {
  const current = getMockEntries();
  const next: MockTimeEntry = {
    ...entry,
    id: `mock-entry-${Date.now()}`,
  };
  const merged = [next, ...current];
  localStorage.setItem(MOCK_ENTRIES_KEY, JSON.stringify(merged));
  return next;
}

export function buildMockDashboardData(weekStart: Date, weekEnd: Date): WeeklyDashboardData {
  const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const daily = weekDays.map((day, index) => {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + index);
    return {
      day,
      date: formatDateDisplay(date),
      hours: 0,
    };
  });

  const entries = getMockEntries()
    .filter((entry) => entry.startMs >= weekStart.getTime() && entry.startMs <= weekEnd.getTime())
    .sort((a, b) => b.startMs - a.startMs);

  entries.forEach((entry) => {
    const dayIndex = new Date(entry.startMs).getDay();
    const normalized = dayIndex === 0 ? 6 : dayIndex - 1;
    daily[normalized].hours = roundHours(daily[normalized].hours + toHours(entry.durationMs));
  });

  const recentEntries = entries.slice(0, 10).map((entry) => ({
    id: entry.id,
    taskName: entry.taskName,
    durationHours: roundHours(toHours(entry.durationMs)),
    description: entry.description,
    startedAt: entry.startMs,
  }));

  const totalHours = roundHours(daily.reduce((sum, item) => sum + item.hours, 0));

  return {
    totalHours,
    daily,
    recentEntries,
  };
}
