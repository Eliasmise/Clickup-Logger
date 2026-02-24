export interface ClickUpStatus {
  status?: string;
  name?: string;
  color?: string;
  type?: string;
}

export interface ClickUpTag {
  name: string;
}

export interface ClickUpCustomField {
  id?: string;
  name: string;
  value?: unknown;
  type?: string;
}

export interface ClickUpTask {
  id: string;
  name: string;
  url?: string;
  status?: ClickUpStatus;
  tags?: ClickUpTag[];
  custom_fields?: ClickUpCustomField[];
}

export interface ClickUpUser {
  id: number;
  username?: string;
  email?: string;
}

export interface ClickUpTimeEntry {
  id: string;
  task?: {
    id: string;
    name?: string;
  };
  description?: string;
  start?: string;
  end?: string;
  duration?: string;
}

export interface WeeklyDashboardData {
  totalHours: number;
  daily: Array<{
    day: string;
    date: string;
    hours: number;
  }>;
  recentEntries: Array<{
    id: string;
    taskName: string;
    durationHours: number;
    description: string;
    startedAt: number;
  }>;
}

export interface AppSettings {
  teamId: string;
  listIds: string[];
  spaceIds: string[];
  statuses: string[];
  mockMode: boolean;
}

export interface AppSettingsWithTokenState extends AppSettings {
  hasToken: boolean;
}

export interface SaveSettingsInput extends AppSettings {
  token?: string;
}

export interface GetTasksInput {
  teamId: string;
  listIds?: string[];
  spaceIds?: string[];
  statuses: string[];
  userId: number;
}

export interface AddTimeEntryInput {
  teamId: string;
  taskId: string;
  startMs: number;
  durationMs: number;
  description: string;
}

export interface GetWeekEntriesInput {
  teamId: string;
  userId: number;
  weekStartMs: number;
  weekEndMs: number;
}

export interface TestConnectionResult {
  ok: boolean;
  userName?: string;
  userId?: number;
  message?: string;
}

export const DEFAULT_STATUSES = [
  'Internal Review',
  'In Progress',
  'Pre-Mortem',
  'Queued',
];
