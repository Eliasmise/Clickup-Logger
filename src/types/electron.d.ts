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
} from '../../shared/types';

declare global {
  interface Window {
    electronAPI: {
      settings: {
        get: () => Promise<AppSettingsWithTokenState>;
        save: (input: SaveSettingsInput) => Promise<AppSettingsWithTokenState>;
        clearToken: () => Promise<AppSettingsWithTokenState>;
      };
      clickup: {
        testConnection: (input?: { token?: string }) => Promise<TestConnectionResult>;
        getCurrentUser: () => Promise<ClickUpUser>;
        getTasksAssignedToUser: (input: GetTasksInput) => Promise<ClickUpTask[]>;
        addTimeEntry: (input: AddTimeEntryInput) => Promise<ClickUpTimeEntry>;
        getTimeEntriesForUserWeek: (input: GetWeekEntriesInput) => Promise<ClickUpTimeEntry[]>;
      };
      openExternal: (url: string) => Promise<boolean>;
    };
  }
}

export {};
