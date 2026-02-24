import type { WeeklyDashboardData } from '../../shared/types';
import { formatHours } from '../lib/dateUtils';

interface DashboardWeeklySummaryProps {
  data?: WeeklyDashboardData;
  isLoading: boolean;
  errorMessage?: string;
  onRefresh: () => void;
  isMockMode: boolean;
}

export default function DashboardWeeklySummary({
  data,
  isLoading,
  errorMessage,
  onRefresh,
  isMockMode,
}: DashboardWeeklySummaryProps) {
  return (
    <section className="space-y-4">
      <div className="rounded-xl2 bg-offwhite p-5 shadow-soft">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-charcoal">This Week</h2>
            <p className="mt-1 text-sm text-charcoal/70">
              Monday through Sunday totals for your logged time.
              {isMockMode ? ' Mock mode is active.' : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            className="rounded-lg border border-olive/30 px-3 py-2 text-sm font-medium text-olive transition hover:bg-olive hover:text-offwhite"
          >
            Refresh
          </button>
        </div>

        {isLoading && <p className="mt-4 text-sm text-charcoal/70">Loading weekly data...</p>}

        {errorMessage && !isLoading && (
          <p className="mt-4 rounded-lg bg-terracotta/10 px-3 py-2 text-sm text-terracotta">{errorMessage}</p>
        )}

        {!isLoading && !errorMessage && data && (
          <div className="mt-5 grid gap-4 md:grid-cols-4">
            <div className="rounded-xl bg-sand p-4 shadow-sm">
              <p className="text-xs uppercase tracking-wide text-charcoal/60">Total Hours</p>
              <p className="mt-2 text-3xl font-semibold text-forest">{formatHours(data.totalHours)}</p>
            </div>
            {data.daily.map((item) => (
              <div key={`${item.day}-${item.date}`} className="rounded-xl bg-sand p-4 shadow-sm">
                <p className="text-sm font-semibold text-charcoal">{item.day}</p>
                <p className="text-xs text-charcoal/60">{item.date}</p>
                <p className="mt-2 text-xl font-semibold text-olive">{formatHours(item.hours)}h</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-xl2 bg-offwhite p-5 shadow-soft">
        <h3 className="text-lg font-semibold text-charcoal">Recent Time Entries</h3>
        {!data || data.recentEntries.length === 0 ? (
          <p className="mt-3 text-sm text-charcoal/70">No entries found for this week.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr className="border-b border-charcoal/10 text-charcoal/70">
                  <th className="px-3 py-2 font-medium">Task</th>
                  <th className="px-3 py-2 font-medium">Hours</th>
                  <th className="px-3 py-2 font-medium">Description</th>
                </tr>
              </thead>
              <tbody>
                {data.recentEntries.map((entry) => (
                  <tr key={entry.id} className="border-b border-charcoal/5 align-top">
                    <td className="px-3 py-2 text-charcoal">{entry.taskName}</td>
                    <td className="px-3 py-2 text-charcoal">{formatHours(entry.durationHours)}</td>
                    <td className="px-3 py-2 text-charcoal/80">{entry.description || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
