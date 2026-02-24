import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  AppSettingsWithTokenState,
  ClickUpTimeEntry,
  SaveSettingsInput,
  TestConnectionResult,
  WeeklyDashboardData,
} from '../shared/types';
import TaskTable from './components/TaskTable';
import DashboardWeeklySummary from './components/DashboardWeeklySummary';
import SettingsForm from './components/SettingsForm';
import Toasts, { type Toast } from './components/Toasts';
import { clickupClient } from './lib/clickupClient';
import { formatDateDisplay, getWeekBoundsLocal, roundHours, toHours } from './lib/dateUtils';
import { MOCK_USER, addMockEntry, buildMockDashboardData, getMockTasks } from './lib/mockData';

const tabs = [
  { id: 'tasks', label: 'Tasks' },
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'settings', label: 'Settings' },
] as const;

type TabId = (typeof tabs)[number]['id'];

function buildWeeklyDashboard(entries: ClickUpTimeEntry[], weekStart: Date): WeeklyDashboardData {
  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const daily = dayNames.map((day, index) => {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + index);
    return {
      day,
      date: formatDateDisplay(date),
      hours: 0,
    };
  });

  const recentEntries = entries
    .map((entry) => {
      const durationMs = Number(entry.duration ?? '0');
      const startedAt = Number(entry.start ?? '0');

      return {
        id: entry.id,
        taskName: entry.task?.name || (entry.task?.id ? `Task ${entry.task.id}` : 'Unknown Task'),
        durationHours: roundHours(toHours(durationMs)),
        description: entry.description?.trim() || '—',
        startedAt,
        durationMs,
      };
    })
    .sort((a, b) => b.startedAt - a.startedAt);

  recentEntries.forEach((entry) => {
    if (!entry.startedAt || !Number.isFinite(entry.startedAt)) {
      return;
    }

    const day = new Date(entry.startedAt).getDay();
    const index = day === 0 ? 6 : day - 1;
    daily[index].hours = roundHours(daily[index].hours + toHours(entry.durationMs));
  });

  return {
    totalHours: roundHours(daily.reduce((sum, item) => sum + item.hours, 0)),
    daily,
    recentEntries: recentEntries.slice(0, 10).map((entry) => ({
      id: entry.id,
      taskName: entry.taskName,
      durationHours: entry.durationHours,
      description: entry.description,
      startedAt: entry.startedAt,
    })),
  };
}

export default function App() {
  const queryClient = useQueryClient();
  const [settings, setSettings] = useState<AppSettingsWithTokenState | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>('tasks');
  const [loadingSettings, setLoadingSettings] = useState(true);
  const [submittingTaskId, setSubmittingTaskId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toastIdRef = useRef(0);

  const addToast = (type: Toast['type'], message: string) => {
    toastIdRef.current += 1;
    const id = toastIdRef.current;
    setToasts((current) => [...current, { id, type, message }]);

    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, 5000);
  };

  useEffect(() => {
    const load = async () => {
      setLoadingSettings(true);
      try {
        const stored = await window.electronAPI.settings.get();
        setSettings(stored);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Failed to load settings.';
        addToast('error', message);
      } finally {
        setLoadingSettings(false);
      }
    };

    void load();
  }, []);

  const isMockMode = Boolean(settings?.mockMode && !settings?.hasToken);
  const hasToken = Boolean(settings?.hasToken);

  useEffect(() => {
    if (!settings) {
      return;
    }

    if (!hasToken && !isMockMode) {
      setActiveTab('settings');
    }
  }, [hasToken, isMockMode, settings]);

  const userQuery = useQuery({
    queryKey: ['current-user', hasToken, isMockMode],
    enabled: Boolean(settings) && (isMockMode || hasToken),
    queryFn: () => (isMockMode ? Promise.resolve(MOCK_USER) : clickupClient.getCurrentUser()),
  });

  const userId = userQuery.data?.id;
  const weekBounds = useMemo(() => getWeekBoundsLocal(), []);

  const tasksQuery = useQuery({
    queryKey: [
      'tasks',
      userId,
      settings?.teamId,
      settings?.listIds.join(','),
      settings?.spaceIds.join(','),
      settings?.statuses.join(','),
      isMockMode,
    ],
    enabled: Boolean(settings && userId && (isMockMode || (hasToken && settings.teamId.trim()))),
    queryFn: () => {
      if (!settings || !userId) {
        return Promise.resolve([]);
      }

      if (isMockMode) {
        return Promise.resolve(getMockTasks(settings.statuses));
      }

      return clickupClient.getTasksAssignedToUser({
        teamId: settings.teamId,
        listIds: settings.listIds,
        spaceIds: settings.spaceIds,
        statuses: settings.statuses,
        userId,
      });
    },
  });

  const dashboardQuery = useQuery({
    queryKey: ['dashboard', userId, settings?.teamId, weekBounds.weekStartMs, weekBounds.weekEndMs, isMockMode],
    enabled: Boolean(settings && userId && (isMockMode || (hasToken && settings.teamId.trim()))),
    queryFn: async () => {
      if (!settings || !userId) {
        return null;
      }

      if (isMockMode) {
        return buildMockDashboardData(weekBounds.weekStart, weekBounds.weekEnd);
      }

      const entries = await clickupClient.getTimeEntriesForUserWeek({
        teamId: settings.teamId,
        userId,
        weekStartMs: weekBounds.weekStartMs,
        weekEndMs: weekBounds.weekEndMs,
      });
      return buildWeeklyDashboard(entries, weekBounds.weekStart);
    },
  });

  const onRefresh = async () => {
    await Promise.all([userQuery.refetch(), tasksQuery.refetch(), dashboardQuery.refetch()]);
    addToast('info', 'Data refreshed.');
  };

  const handleSaveSettings = async (input: SaveSettingsInput) => {
    const saved = await window.electronAPI.settings.save(input);
    setSettings(saved);
    await queryClient.invalidateQueries();
    addToast('success', 'Settings saved.');
  };

  const handleClearToken = async () => {
    const saved = await window.electronAPI.settings.clearToken();
    setSettings(saved);
    await queryClient.invalidateQueries();
    addToast('info', 'Token cleared.');
  };

  const handleTestConnection = (token?: string): Promise<TestConnectionResult> => {
    return clickupClient.testConnection(token ? { token } : undefined);
  };

  const handleLogTime = async (input: {
    taskId: string;
    taskName: string;
    date: string;
    startTime?: string;
    hours: number;
    note: string;
  }) => {
    if (!settings) {
      addToast('error', 'Settings are not loaded yet.');
      return false;
    }

    if (!isMockMode && !settings.teamId.trim()) {
      addToast('error', 'Team/Workspace ID is required in Settings.');
      return false;
    }

    const [year, month, day] = input.date.split('-').map(Number);
    const [hourPart, minutePart] = (input.startTime || '09:00').split(':').map(Number);
    const start = new Date(year, (month || 1) - 1, day || 1, hourPart || 9, minutePart || 0, 0, 0);

    const durationMs = Math.round(input.hours * 60 * 60 * 1000);
    if (durationMs <= 0) {
      addToast('error', 'Hours must be greater than 0.');
      return false;
    }

    if (!input.note.trim()) {
      addToast('error', 'Description is required.');
      return false;
    }

    setSubmittingTaskId(input.taskId);

    try {
      if (isMockMode) {
        addMockEntry({
          taskId: input.taskId,
          taskName: input.taskName,
          description: input.note,
          startMs: start.getTime(),
          durationMs,
        });
      } else {
        await clickupClient.addTimeEntry({
          teamId: settings.teamId,
          taskId: input.taskId,
          startMs: start.getTime(),
          durationMs,
          description: input.note,
        });
      }

      addToast('success', `Logged ${input.hours}h on ${input.taskName}.`);
      await dashboardQuery.refetch();
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to log time entry.';
      addToast('error', message);
      return false;
    } finally {
      setSubmittingTaskId(null);
    }
  };

  if (loadingSettings || !settings) {
    return <div className="min-h-screen bg-sand p-8 text-charcoal">Loading app settings...</div>;
  }

  const refreshDisabled = userQuery.isLoading || tasksQuery.isLoading || dashboardQuery.isLoading;
  const needsSetup = !hasToken && !isMockMode;

  return (
    <div className="min-h-screen bg-sand text-charcoal">
      <Toasts toasts={toasts} onDismiss={(id) => setToasts((current) => current.filter((toast) => toast.id !== id))} />

      <header className="sticky top-0 z-20 border-b border-charcoal/10 bg-offwhite/90 px-6 py-4 backdrop-blur">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-forest">ClickUp Time Tracker</h1>
            <p className="text-sm text-charcoal/70">
              {isMockMode ? 'Mock Mode enabled (no API calls)' : 'Track assigned tasks and log time directly to ClickUp'}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshDisabled || needsSetup}
              className="rounded-lg border border-olive/30 px-4 py-2 text-sm font-medium text-olive transition hover:bg-olive hover:text-offwhite disabled:cursor-not-allowed disabled:opacity-50"
            >
              Refresh
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className="rounded-lg border border-charcoal/20 px-4 py-2 text-sm font-medium text-charcoal transition hover:bg-charcoal hover:text-offwhite"
            >
              ⚙ Settings
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] px-6 py-6">
        <nav className="mb-5 flex gap-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                activeTab === tab.id
                  ? 'bg-forest text-offwhite shadow-soft'
                  : 'bg-offwhite text-charcoal hover:bg-tan/45'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {activeTab === 'tasks' && (
          <section className="space-y-4">
            {!isMockMode && !settings.teamId && (
              <div className="rounded-xl2 border border-terracotta/30 bg-terracotta/10 px-4 py-3 text-sm text-terracotta">
                Add Team/Workspace ID in Settings to fetch tasks.
              </div>
            )}

            {needsSetup && (
              <div className="rounded-xl2 border border-terracotta/30 bg-terracotta/10 px-4 py-3 text-sm text-terracotta">
                Add your Personal Access Token in Settings, or enable Mock Mode.
              </div>
            )}

            {userQuery.error && !needsSetup && (
              <div className="rounded-xl2 border border-terracotta/30 bg-terracotta/10 px-4 py-3 text-sm text-terracotta">
                {userQuery.error instanceof Error ? userQuery.error.message : 'Failed to load current user.'}
              </div>
            )}

            {tasksQuery.isLoading && !needsSetup && (
              <div className="rounded-xl2 bg-offwhite px-4 py-3 text-sm text-charcoal/70 shadow-soft">Loading tasks...</div>
            )}

            {tasksQuery.error && !needsSetup && (
              <div className="rounded-xl2 border border-terracotta/30 bg-terracotta/10 px-4 py-3 text-sm text-terracotta">
                {tasksQuery.error instanceof Error ? tasksQuery.error.message : 'Failed to load tasks.'}
              </div>
            )}

            {!tasksQuery.isLoading && !needsSetup && userId && (
              <TaskTable
                tasks={tasksQuery.data ?? []}
                userId={userId}
                submittingTaskId={submittingTaskId}
                disabled={Boolean(needsSetup || userQuery.isLoading)}
                isMockMode={isMockMode}
                onLogTime={handleLogTime}
              />
            )}
          </section>
        )}

        {activeTab === 'dashboard' && (
          <DashboardWeeklySummary
            data={dashboardQuery.data ?? undefined}
            isLoading={dashboardQuery.isLoading}
            errorMessage={
              dashboardQuery.error
                ? dashboardQuery.error instanceof Error
                  ? dashboardQuery.error.message
                  : 'Failed to load dashboard data.'
                : undefined
            }
            onRefresh={onRefresh}
            isMockMode={isMockMode}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsForm
            settings={settings}
            onSave={handleSaveSettings}
            onClearToken={handleClearToken}
            onTestConnection={handleTestConnection}
          />
        )}
      </main>
    </div>
  );
}
