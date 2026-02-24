import { app, BrowserWindow, ipcMain, shell } from 'electron';
import path from 'node:path';
import { promises as fs } from 'node:fs';
import {
  addTimeEntry,
  getCurrentUser,
  getTasksAssignedToUser,
  getTimeEntriesForUserWeek,
} from './clickupApi';
import { SecureTokenStore } from './secureStore';
import {
  DEFAULT_STATUSES,
  type AppSettings,
  type AppSettingsWithTokenState,
  type SaveSettingsInput,
  type TestConnectionResult,
} from '../shared/types';

const isDev = !app.isPackaged;

const DEFAULT_SETTINGS: AppSettings = {
  teamId: '',
  listIds: [],
  spaceIds: [],
  statuses: DEFAULT_STATUSES,
  mockMode: false,
};

let mainWindow: BrowserWindow | null = null;
let tokenStore: SecureTokenStore;
let settingsPath = '';

function normalizeStringList(list: string[] | undefined) {
  return (list ?? [])
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function normalizeStatuses(statuses: string[] | undefined) {
  const normalized = normalizeStringList(statuses).map((status) =>
    status.trim().toLowerCase() === 'primordial' ? 'Pre-Mortem' : status,
  );

  return [...new Set(normalized)];
}

function normalizeSettings(input: Partial<AppSettings>): AppSettings {
  const statuses = normalizeStatuses(input.statuses);

  return {
    teamId: (input.teamId ?? '').trim(),
    listIds: normalizeStringList(input.listIds),
    spaceIds: normalizeStringList(input.spaceIds),
    statuses: statuses.length > 0 ? statuses : [...DEFAULT_STATUSES],
    mockMode: Boolean(input.mockMode),
  };
}

async function readSettings() {
  try {
    const raw = await fs.readFile(settingsPath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return normalizeSettings(parsed);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

async function writeSettings(settings: AppSettings) {
  await fs.writeFile(settingsPath, JSON.stringify(settings, null, 2), 'utf8');
}

function toPublicSettings(settings: AppSettings, hasToken: boolean): AppSettingsWithTokenState {
  return {
    ...settings,
    hasToken,
  };
}

async function requireToken() {
  const token = await tokenStore.getToken();
  if (!token) {
    throw new Error('No Personal Access Token found. Add one in Settings.');
  }
  return token;
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1320,
    height: 840,
    minWidth: 1100,
    minHeight: 700,
    backgroundColor: '#EFE5D2',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    title: 'ClickUp Time Tracker',
  });

  if (isDev && process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../../dist/index.html'));
  }
}

function registerIpcHandlers() {
  ipcMain.handle('settings:get', async () => {
    const settings = await readSettings();
    const hasToken = Boolean(await tokenStore.getToken());
    return toPublicSettings(settings, hasToken);
  });

  ipcMain.handle('settings:save', async (_event, input: SaveSettingsInput) => {
    const normalized = normalizeSettings(input);
    await writeSettings(normalized);

    if (input.token !== undefined) {
      const candidateToken = input.token.trim();
      if (candidateToken.length > 0) {
        await tokenStore.setToken(candidateToken);
      }
    }

    const hasToken = Boolean(await tokenStore.getToken());
    return toPublicSettings(normalized, hasToken);
  });

  ipcMain.handle('settings:clearToken', async () => {
    await tokenStore.clearToken();
    const settings = await readSettings();
    return toPublicSettings(settings, false);
  });

  ipcMain.handle('clickup:testConnection', async (_event, payload?: { token?: string }) => {
    const inputToken = payload?.token?.trim();
    const token = inputToken && inputToken.length > 0 ? inputToken : await tokenStore.getToken();

    if (!token) {
      return {
        ok: false,
        message: 'Token is required for test connection.',
      } as TestConnectionResult;
    }

    try {
      const user = await getCurrentUser(token);
      return {
        ok: true,
        userName: user.username || user.email || `User ${user.id}`,
        userId: user.id,
      } as TestConnectionResult;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Connection failed.';
      return {
        ok: false,
        message,
      } as TestConnectionResult;
    }
  });

  ipcMain.handle('clickup:getCurrentUser', async () => {
    const token = await requireToken();
    return getCurrentUser(token);
  });

  ipcMain.handle('clickup:getTasksAssignedToUser', async (_event, input) => {
    const token = await requireToken();
    return getTasksAssignedToUser(token, input);
  });

  ipcMain.handle('clickup:addTimeEntry', async (_event, input) => {
    const token = await requireToken();
    return addTimeEntry(token, input);
  });

  ipcMain.handle('clickup:getTimeEntriesForUserWeek', async (_event, input) => {
    const token = await requireToken();
    return getTimeEntriesForUserWeek(token, input);
  });

  ipcMain.handle('shell:openExternal', async (_event, url: string) => {
    if (typeof url === 'string' && /^https?:\/\//i.test(url)) {
      await shell.openExternal(url);
      return true;
    }
    return false;
  });
}

app.whenReady().then(async () => {
  const userData = app.getPath('userData');
  settingsPath = path.join(userData, 'settings.json');
  tokenStore = new SecureTokenStore(userData);

  registerIpcHandlers();
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
