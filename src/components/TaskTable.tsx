import type { ClickUpTask } from '../../shared/types';
import TaskRowTimeLogger from './TaskRowTimeLogger';

interface TaskTableProps {
  tasks: ClickUpTask[];
  userId: number;
  submittingTaskId: string | null;
  disabled: boolean;
  isMockMode: boolean;
  onLogTime: (input: {
    taskId: string;
    taskName: string;
    date: string;
    startTime?: string;
    hours: number;
    note: string;
  }) => Promise<boolean>;
}

function normalizeText(value: string) {
  return value.trim().toLowerCase();
}

function extractTaskStatus(task: ClickUpTask) {
  return task.status?.status ?? task.status?.name ?? 'Unknown';
}

function extractClient(task: ClickUpTask) {
  const customFields = task.custom_fields ?? [];
  const clientField = customFields.find((field) => normalizeText(field.name) === 'client');

  if (clientField?.value !== undefined && clientField?.value !== null) {
    if (typeof clientField.value === 'string') {
      const value = clientField.value.trim();
      if (value.length > 0) {
        return value;
      }
    }

    if (typeof clientField.value === 'object') {
      const named = clientField.value as { name?: string; label?: string; value?: string };
      const candidate = named.name ?? named.label ?? named.value;
      if (candidate?.trim()) {
        return candidate.trim();
      }
    }
  }

  const tags = task.tags ?? [];
  const explicitClientTag = tags.find((tag) => /^client\s*[:\-]/i.test(tag.name));
  if (explicitClientTag) {
    return explicitClientTag.name.replace(/^client\s*[:\-]\s*/i, '').trim() || explicitClientTag.name;
  }

  const bestEffortTag = tags.find((tag) =>
    /[A-Za-z]/.test(tag.name) && !/bug|frontend|backend|internal|urgent/i.test(tag.name),
  );

  if (bestEffortTag) {
    return bestEffortTag.name;
  }

  return '—';
}

export default function TaskTable({
  tasks,
  userId,
  submittingTaskId,
  disabled,
  isMockMode,
  onLogTime,
}: TaskTableProps) {
  if (tasks.length === 0) {
    return (
      <div className="rounded-xl2 bg-offwhite p-6 shadow-soft">
        <p className="text-sm text-charcoal/70">
          No assigned tasks were found for the selected status filters.
          {isMockMode ? ' Add mock entries from Settings or adjust statuses.' : ''}
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl2 bg-offwhite shadow-soft">
      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm text-charcoal">
          <thead className="bg-tan/35 text-xs uppercase tracking-wide text-charcoal/70">
            <tr>
              <th className="px-3 py-3 font-semibold">Task</th>
              <th className="px-3 py-3 font-semibold">Status</th>
              <th className="px-3 py-3 font-semibold">Client</th>
              <th className="px-3 py-3 font-semibold">Date</th>
              <th className="px-3 py-3 font-semibold">Start</th>
              <th className="px-3 py-3 font-semibold">Hours</th>
              <th className="px-3 py-3 font-semibold">Note / Description</th>
              <th className="px-3 py-3 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((task) => (
              <TaskRowTimeLogger
                key={task.id}
                task={task}
                taskStatus={extractTaskStatus(task)}
                clientName={extractClient(task)}
                userId={userId}
                submitting={submittingTaskId === task.id}
                disabled={disabled}
                isMockMode={isMockMode}
                onLogTime={onLogTime}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
