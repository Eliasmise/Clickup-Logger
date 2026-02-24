import type {
  AddTimeEntryInput,
  ClickUpTask,
  ClickUpTimeEntry,
  ClickUpUser,
  GetTasksInput,
  GetWeekEntriesInput,
  TestConnectionResult,
} from '../../shared/types';

export const clickupClient = {
  testConnection(input?: { token?: string }): Promise<TestConnectionResult> {
    return window.electronAPI.clickup.testConnection(input);
  },
  getCurrentUser(): Promise<ClickUpUser> {
    return window.electronAPI.clickup.getCurrentUser();
  },
  getTasksAssignedToUser(input: GetTasksInput): Promise<ClickUpTask[]> {
    return window.electronAPI.clickup.getTasksAssignedToUser(input);
  },
  addTimeEntry(input: AddTimeEntryInput): Promise<ClickUpTimeEntry> {
    return window.electronAPI.clickup.addTimeEntry(input);
  },
  getTimeEntriesForUserWeek(input: GetWeekEntriesInput): Promise<ClickUpTimeEntry[]> {
    return window.electronAPI.clickup.getTimeEntriesForUserWeek(input);
  },
};
