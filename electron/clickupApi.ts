import type {
  AddTimeEntryInput,
  ClickUpTask,
  ClickUpTimeEntry,
  ClickUpUser,
  GetTasksInput,
  GetWeekEntriesInput,
} from '../shared/types';

const CLICKUP_API_BASE = 'https://api.clickup.com/api/v2';

class ClickUpApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function requestJson<T>(token: string, path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  headers.set('Authorization', token);
  headers.set('Content-Type', 'application/json');

  const response = await fetch(`${CLICKUP_API_BASE}${path}`, {
    ...init,
    headers,
  });

  if (!response.ok) {
    let message = `ClickUp request failed (${response.status})`;
    try {
      const errorJson = (await response.json()) as { err?: string; error?: string; message?: string };
      message =
        errorJson.err ??
        errorJson.error ??
        errorJson.message ??
        (response.status === 429
          ? 'Rate limit reached. Please wait and retry.'
          : `ClickUp request failed (${response.status})`);
    } catch {
      if (response.status === 429) {
        message = 'Rate limit reached. Please wait and retry.';
      }
    }

    throw new ClickUpApiError(message, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

function normalizeStatus(value: string) {
  return value.trim().toLowerCase();
}

function getTaskStatusName(task: ClickUpTask) {
  return task.status?.status ?? task.status?.name ?? '';
}

async function fetchPagedTasks(token: string, path: string, params: URLSearchParams) {
  const allTasks: ClickUpTask[] = [];

  for (let page = 0; page < 50; page += 1) {
    const pageParams = new URLSearchParams(params);
    pageParams.set('page', String(page));

    const result = await requestJson<{ tasks?: ClickUpTask[]; last_page?: boolean }>(
      token,
      `${path}?${pageParams.toString()}`,
      { method: 'GET' },
    );

    const tasks = result.tasks ?? [];
    allTasks.push(...tasks);

    if (result.last_page || tasks.length === 0) {
      break;
    }
  }

  return allTasks;
}

function buildTaskQueryParams(userId: number, statuses: string[]) {
  const params = new URLSearchParams();
  params.set('archived', 'false');
  params.set('subtasks', 'true');
  params.append('assignees[]', String(userId));

  statuses.forEach((status) => {
    params.append('statuses[]', status);
  });

  return params;
}

export async function getCurrentUser(token: string) {
  const response = await requestJson<{ user: ClickUpUser }>(token, '/user', { method: 'GET' });
  return response.user;
}

export async function getTasksAssignedToUser(token: string, input: GetTasksInput) {
  const { teamId, listIds = [], spaceIds = [], statuses, userId } = input;

  if (!teamId.trim()) {
    throw new Error('Team/Workspace ID is required.');
  }

  const statusSet = new Set(statuses.map(normalizeStatus));
  const query = buildTaskQueryParams(userId, statuses);

  const fetchers: Array<Promise<ClickUpTask[]>> = [];
  if (listIds.length > 0) {
    listIds.forEach((listId) => {
      fetchers.push(fetchPagedTasks(token, `/list/${listId}/task`, query));
    });
  } else if (spaceIds.length > 0) {
    spaceIds.forEach((spaceId) => {
      fetchers.push(fetchPagedTasks(token, `/space/${spaceId}/task`, query));
    });
  } else {
    fetchers.push(fetchPagedTasks(token, `/team/${teamId}/task`, query));
  }

  let tasks: ClickUpTask[];
  try {
    const fetched = await Promise.all(fetchers);
    tasks = fetched.flat();
  } catch (error) {
    if (
      listIds.length === 0 &&
      spaceIds.length === 0 &&
      error instanceof ClickUpApiError &&
      (error.status === 400 || error.status === 404)
    ) {
      throw new Error(
        'Could not fetch team-wide tasks. Add one or more List IDs or Space IDs in Settings and retry.',
      );
    }
    throw error;
  }

  const deduped = new Map<string, ClickUpTask>();
  tasks.forEach((task) => {
    if (!deduped.has(task.id)) {
      deduped.set(task.id, task);
    }
  });

  return [...deduped.values()].filter((task) => {
    if (statusSet.size === 0) {
      return true;
    }

    const statusName = normalizeStatus(getTaskStatusName(task));
    return statusSet.has(statusName);
  });
}

export async function addTimeEntry(token: string, input: AddTimeEntryInput) {
  const payload = {
    tid: input.taskId,
    start: input.startMs,
    duration: input.durationMs,
    description: input.description,
    billable: false,
  };

  const response = await requestJson<{ data?: ClickUpTimeEntry; id?: string }>(
    token,
    `/team/${input.teamId}/time_entries`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );

  return response.data ??
    ({
      id: response.id ?? `${Date.now()}`,
      description: input.description,
      duration: String(input.durationMs),
      start: String(input.startMs),
      end: String(input.startMs + input.durationMs),
    } as ClickUpTimeEntry);
}

export async function getTimeEntriesForUserWeek(token: string, input: GetWeekEntriesInput) {
  const params = new URLSearchParams();
  params.set('start_date', String(input.weekStartMs));
  params.set('end_date', String(input.weekEndMs));
  params.set('assignee', String(input.userId));
  params.set('include_task_tags', 'true');
  params.set('include_location_names', 'true');

  const response = await requestJson<{ data?: ClickUpTimeEntry[] }>(
    token,
    `/team/${input.teamId}/time_entries?${params.toString()}`,
    { method: 'GET' },
  );

  return response.data ?? [];
}
