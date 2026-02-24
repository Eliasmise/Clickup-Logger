import { useEffect, useMemo, useState } from 'react';
import type {
  AppSettingsWithTokenState,
  SaveSettingsInput,
  TestConnectionResult,
} from '../../shared/types';

interface SettingsFormProps {
  settings: AppSettingsWithTokenState;
  onSave: (input: SaveSettingsInput) => Promise<void>;
  onClearToken: () => Promise<void>;
  onTestConnection: (token?: string) => Promise<TestConnectionResult>;
}

function toCsv(value: string[]) {
  return value.join(', ');
}

function parseCsv(value: string) {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function parseStatuses(value: string) {
  return value
    .split(/\r?\n|,/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export default function SettingsForm({ settings, onSave, onClearToken, onTestConnection }: SettingsFormProps) {
  const [token, setToken] = useState('');
  const [teamId, setTeamId] = useState(settings.teamId);
  const [listIds, setListIds] = useState(toCsv(settings.listIds));
  const [spaceIds, setSpaceIds] = useState(toCsv(settings.spaceIds));
  const [statusText, setStatusText] = useState(settings.statuses.join('\n'));
  const [mockMode, setMockMode] = useState(settings.mockMode);

  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [inlineMessage, setInlineMessage] = useState<string>('');
  const [inlineError, setInlineError] = useState<string>('');

  useEffect(() => {
    setTeamId(settings.teamId);
    setListIds(toCsv(settings.listIds));
    setSpaceIds(toCsv(settings.spaceIds));
    setStatusText(settings.statuses.join('\n'));
    setMockMode(settings.mockMode);
    setToken('');
  }, [settings]);

  const tokenLabel = useMemo(() => {
    if (settings.hasToken) {
      return 'Personal Access Token (saved securely. enter a new token to replace it)';
    }
    return 'Personal Access Token';
  }, [settings.hasToken]);

  const handleSave = async () => {
    setInlineError('');
    setInlineMessage('');

    const statuses = parseStatuses(statusText);
    if (statuses.length === 0) {
      setInlineError('At least one status is required.');
      return;
    }

    if (!mockMode && !teamId.trim()) {
      setInlineError('Team/Workspace ID is required unless Mock Mode is enabled.');
      return;
    }

    if (!mockMode && !settings.hasToken && !token.trim()) {
      setInlineError('A Personal Access Token is required unless Mock Mode is enabled.');
      return;
    }

    setIsSaving(true);
    try {
      await onSave({
        token: token.trim() ? token : undefined,
        teamId: teamId.trim(),
        listIds: parseCsv(listIds),
        spaceIds: parseCsv(spaceIds),
        statuses,
        mockMode,
      });
      setToken('');
      setInlineMessage('Settings saved.');
    } catch (error) {
      setInlineError(error instanceof Error ? error.message : 'Failed to save settings.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleTestConnection = async () => {
    setInlineError('');
    setInlineMessage('');
    setIsTesting(true);

    try {
      const result = await onTestConnection(token.trim() ? token : undefined);
      if (result.ok) {
        const name = result.userName ?? 'Connected user';
        setInlineMessage(`Connection successful: ${name}`);
      } else {
        setInlineError(result.message ?? 'Connection test failed.');
      }
    } catch (error) {
      setInlineError(error instanceof Error ? error.message : 'Connection test failed.');
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="rounded-xl2 bg-offwhite p-6 shadow-soft">
      <h2 className="text-xl font-semibold text-charcoal">Settings</h2>
      <p className="mt-1 text-sm text-charcoal/70">Configure authentication, scope, statuses, and local mock mode.</p>

      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <label className="space-y-2 text-sm text-charcoal">
          <span className="font-medium">{tokenLabel}</span>
          <input
            type="password"
            value={token}
            onChange={(event) => setToken(event.target.value)}
            placeholder={settings.hasToken ? 'Token saved. Enter new value to replace.' : 'Paste ClickUp PAT'}
            className="w-full rounded-lg border border-charcoal/20 bg-sand px-3 py-2 text-charcoal focus:border-olive focus:outline-none"
          />
        </label>

        <label className="space-y-2 text-sm text-charcoal">
          <span className="font-medium">Team / Workspace ID</span>
          <input
            type="text"
            value={teamId}
            onChange={(event) => setTeamId(event.target.value)}
            placeholder="Required for real API mode"
            className="w-full rounded-lg border border-charcoal/20 bg-sand px-3 py-2 text-charcoal focus:border-olive focus:outline-none"
          />
        </label>

        <label className="space-y-2 text-sm text-charcoal">
          <span className="font-medium">List IDs (optional, comma-separated)</span>
          <input
            type="text"
            value={listIds}
            onChange={(event) => setListIds(event.target.value)}
            placeholder="12345, 98765"
            className="w-full rounded-lg border border-charcoal/20 bg-sand px-3 py-2 text-charcoal focus:border-olive focus:outline-none"
          />
        </label>

        <label className="space-y-2 text-sm text-charcoal">
          <span className="font-medium">Space IDs (optional, comma-separated)</span>
          <input
            type="text"
            value={spaceIds}
            onChange={(event) => setSpaceIds(event.target.value)}
            placeholder="24680, 13579"
            className="w-full rounded-lg border border-charcoal/20 bg-sand px-3 py-2 text-charcoal focus:border-olive focus:outline-none"
          />
        </label>
      </div>

      <label className="mt-5 block space-y-2 text-sm text-charcoal">
        <span className="font-medium">Allowed Task Statuses (comma or newline separated)</span>
        <textarea
          value={statusText}
          onChange={(event) => setStatusText(event.target.value)}
          className="h-28 w-full rounded-lg border border-charcoal/20 bg-sand px-3 py-2 text-charcoal focus:border-olive focus:outline-none"
        />
      </label>

      <label className="mt-5 inline-flex items-center gap-2 rounded-lg border border-charcoal/15 bg-sand px-3 py-2 text-sm text-charcoal">
        <input
          type="checkbox"
          checked={mockMode}
          onChange={(event) => setMockMode(event.target.checked)}
          className="h-4 w-4 accent-olive"
        />
        Enable Mock Mode when no token is set
      </label>

      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={handleTestConnection}
          disabled={isTesting}
          className="rounded-lg border border-olive/35 px-4 py-2 text-sm font-medium text-olive transition hover:bg-olive hover:text-offwhite disabled:opacity-60"
        >
          {isTesting ? 'Testing...' : 'Test Connection'}
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          className="rounded-lg bg-olive px-4 py-2 text-sm font-semibold text-offwhite transition hover:bg-forest disabled:opacity-60"
        >
          {isSaving ? 'Saving...' : 'Save Settings'}
        </button>
        <button
          type="button"
          onClick={onClearToken}
          className="rounded-lg border border-terracotta/40 px-4 py-2 text-sm font-medium text-terracotta transition hover:bg-terracotta hover:text-offwhite"
        >
          Clear Token (Logout)
        </button>
      </div>

      {inlineMessage && <p className="mt-4 text-sm text-olive">{inlineMessage}</p>}
      {inlineError && <p className="mt-4 text-sm text-terracotta">{inlineError}</p>}
    </div>
  );
}
