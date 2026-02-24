import { contextBridge, ipcRenderer } from 'electron';
import type {
  AddTimeEntryInput,
  AppSettingsWithTokenState,
  ClickUpTask,
  ClickUpTimeEntry,
  ClickUpUser,
  GetTasksInput,
  GetWeekEntriesInput,
  SaveSettingsInput,
  TestConnectionResult,
} from '../shared/types';

const electronAPI = {
  settings: {
    get: () => ipcRenderer.invoke('settings:get') as Promise<AppSettingsWithTokenState>,
    save: (input: SaveSettingsInput) =>
      ipcRenderer.invoke('settings:save', input) as Promise<AppSettingsWithTokenState>,
    clearToken: () => ipcRenderer.invoke('settings:clearToken') as Promise<AppSettingsWithTokenState>,
  },
  clickup: {
    testConnection: (input?: { token?: string }) =>
      ipcRenderer.invoke('clickup:testConnection', input) as Promise<TestConnectionResult>,
    getCurrentUser: () => ipcRenderer.invoke('clickup:getCurrentUser') as Promise<ClickUpUser>,
    getTasksAssignedToUser: (input: GetTasksInput) =>
      ipcRenderer.invoke('clickup:getTasksAssignedToUser', input) as Promise<ClickUpTask[]>,
    addTimeEntry: (input: AddTimeEntryInput) =>
      ipcRenderer.invoke('clickup:addTimeEntry', input) as Promise<ClickUpTimeEntry>,
    getTimeEntriesForUserWeek: (input: GetWeekEntriesInput) =>
      ipcRenderer.invoke('clickup:getTimeEntriesForUserWeek', input) as Promise<ClickUpTimeEntry[]>,
  },
  openExternal: (url: string) => ipcRenderer.invoke('shell:openExternal', url) as Promise<boolean>,
};

contextBridge.exposeInMainWorld('electronAPI', electronAPI);
