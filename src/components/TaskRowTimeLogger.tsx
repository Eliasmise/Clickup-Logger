import { useMemo, useState } from 'react';
import type { ClickUpTask } from '../../shared/types';

const getTodayLocalIso = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = `${now.getMonth() + 1}`.padStart(2, '0');
  const day = `${now.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
};

interface TaskRowTimeLoggerProps {
  task: ClickUpTask;
  taskStatus: string;
  clientName: string;
  userId: number;
  submitting: boolean;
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

interface PersistedDefaults {
  date: string;
  startTime: string;
  hours: string;
}

function getDefaultsStorageKey(userId: number) {
  return `clickup-time-tracker-defaults-${userId}`;
}

function readDefaults(userId: number): PersistedDefaults {
  const fallback = {
    date: getTodayLocalIso(),
    startTime: '09:00',
    hours: '1',
  };

  const raw = localStorage.getItem(getDefaultsStorageKey(userId));
  if (!raw) return fallback;

  try {
    const parsed = JSON.parse(raw) as Partial<PersistedDefaults>;
    return {
      date: parsed.date || fallback.date,
      startTime: parsed.startTime || fallback.startTime,
      hours: parsed.hours || fallback.hours,
    };
  } catch {
    return fallback;
  }
}

function writeDefaults(userId: number, defaults: PersistedDefaults) {
  localStorage.setItem(getDefaultsStorageKey(userId), JSON.stringify(defaults));
}

export default function TaskRowTimeLogger({
  task,
  taskStatus,
  clientName,
  userId,
  submitting,
  disabled,
  isMockMode,
  onLogTime,
}: TaskRowTimeLoggerProps) {
  const defaults = useMemo(() => readDefaults(userId), [userId]);

  const [date, setDate] = useState(defaults.date);
  const [startTime, setStartTime] = useState(defaults.startTime);
  const [hours, setHours] = useState(defaults.hours);
  const [note, setNote] = useState('');
  const [inlineError, setInlineError] = useState('');

  const updateDefaults = (patch: Partial<PersistedDefaults>) => {
    const next = {
      date,
      startTime,
      hours,
      ...patch,
    };

    writeDefaults(userId, next);
  };

  const onSubmit = async () => {
    const parsedHours = Number(hours);
    if (!Number.isFinite(parsedHours) || parsedHours <= 0) {
      setInlineError('Hours must be greater than 0.');
      return;
    }

    if (!note.trim()) {
      setInlineError('Note/Description is required.');
      return;
    }

    if (!date) {
      setInlineError('Date is required.');
      return;
    }

    setInlineError('');

    const success = await onLogTime({
      taskId: task.id,
      taskName: task.name,
      date,
      startTime: startTime?.trim() || undefined,
      hours: parsedHours,
      note: note.trim(),
    });

    if (success) {
      setNote('');
    }
  };

  const openTask = async () => {
    const fallbackUrl = `https://app.clickup.com/t/${task.id}`;
    await window.electronAPI.openExternal(task.url || fallbackUrl);
  };

  return (
    <tr className="border-b border-charcoal/10 align-top">
      <td className="px-3 py-3">
        <button
          type="button"
          onClick={openTask}
          className="max-w-md truncate text-left font-medium text-forest underline decoration-olive/40 underline-offset-2 hover:text-olive"
        >
          {task.name}
        </button>
        <p className="mt-1 text-xs text-charcoal/60">#{task.id}</p>
      </td>
      <td className="px-3 py-3 text-sm text-charcoal">{taskStatus}</td>
      <td className="px-3 py-3 text-sm text-charcoal">{clientName}</td>
      <td className="px-3 py-3">
        <input
          type="date"
          value={date}
          onChange={(event) => {
            setDate(event.target.value);
            updateDefaults({ date: event.target.value });
          }}
          className="w-36 rounded-lg border border-charcoal/20 bg-offwhite px-2 py-1 text-sm text-charcoal focus:border-olive focus:outline-none"
          disabled={disabled || submitting}
        />
      </td>
      <td className="px-3 py-3">
        <input
          type="time"
          value={startTime}
          onChange={(event) => {
            setStartTime(event.target.value);
            updateDefaults({ startTime: event.target.value });
          }}
          className="w-28 rounded-lg border border-charcoal/20 bg-offwhite px-2 py-1 text-sm text-charcoal focus:border-olive focus:outline-none"
          disabled={disabled || submitting}
        />
      </td>
      <td className="px-3 py-3">
        <input
          type="number"
          min="0.1"
          step="0.1"
          value={hours}
          onChange={(event) => {
            setHours(event.target.value);
            updateDefaults({ hours: event.target.value });
          }}
          className="w-24 rounded-lg border border-charcoal/20 bg-offwhite px-2 py-1 text-sm text-charcoal focus:border-olive focus:outline-none"
          disabled={disabled || submitting}
        />
      </td>
      <td className="px-3 py-3">
        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Required note/description"
          className="h-20 w-72 resize-y rounded-lg border border-charcoal/20 bg-offwhite px-2 py-1 text-sm text-charcoal focus:border-olive focus:outline-none"
          disabled={disabled || submitting}
        />
        {inlineError && <p className="mt-1 text-xs text-terracotta">{inlineError}</p>}
      </td>
      <td className="px-3 py-3">
        <button
          type="button"
          onClick={onSubmit}
          disabled={disabled || submitting}
          className="rounded-lg bg-olive px-3 py-2 text-sm font-medium text-offwhite transition hover:bg-forest disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? 'Logging...' : isMockMode ? 'Log Time (Mock)' : 'Log Time'}
        </button>
      </td>
    </tr>
  );
}
