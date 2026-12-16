import {
  CreateChapterInput,
  CreateMemoryInput,
  CreateMilestoneInput,
  LifeGridDataServiceContract,
  SaveWeeklyJournalInput,
  UpdateMilestoneInput,
} from '../types/contracts';
import {
  LifeChapter,
  MemoryEntry,
  Milestone,
  UserProfile,
  WeeklyJournalEntry,
} from '../types/domain';
import { initialMockProfile } from '../mocks/mockProfile';
import { initialMockMilestones } from '../mocks/mockMilestones';
import { initialMockMemories } from '../mocks/mockMemories';
import { initialMockChapters } from '../mocks/mockChapters';
import { initialMockJournals } from '../mocks/mockJournals';

let profileState: UserProfile = { ...initialMockProfile };
let milestonesState: Milestone[] = [...initialMockMilestones];
let memoriesState: MemoryEntry[] = [...initialMockMemories];
let chaptersState: LifeChapter[] = [...initialMockChapters];
let journalsState: WeeklyJournalEntry[] = [...initialMockJournals];

const nextId = (prefix: string): string =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

/**
 * In-memory mock implementation of LifeGridDataServiceContract.
 * TODO(logic-agent): Replace with SQLite / MMKV / WatermelonDB persistence layer.
 */
export const mockDataService: LifeGridDataServiceContract = {
  async getProfile() {
    return { ...profileState };
  },

  async updateProfile(patch) {
    profileState = { ...profileState, ...patch };
    return { ...profileState };
  },

  async listMilestones() {
    return [...milestonesState].sort((a, b) => b.date.localeCompare(a.date));
  },

  async createMilestone(input: CreateMilestoneInput) {
    const now = new Date().toISOString();
    const created: Milestone = {
      ...input,
      id: nextId('ms'),
      createdAt: now,
      updatedAt: now,
    };
    milestonesState = [created, ...milestonesState];
    return created;
  },

  async updateMilestone(input: UpdateMilestoneInput) {
    const now = new Date().toISOString();
    let updatedItem: Milestone | undefined;
    milestonesState = milestonesState.map(item => {
      if (item.id === input.id) {
        updatedItem = { ...item, ...input, updatedAt: now };
        return updatedItem;
      }
      return item;
    });
    if (!updatedItem) {
      throw new Error(`Milestone ${input.id} not found`);
    }
    return updatedItem;
  },

  async deleteMilestone(id: string) {
    milestonesState = milestonesState.filter(item => item.id !== id);
  },

  async listMemories() {
    return [...memoriesState].sort((a, b) => b.date.localeCompare(a.date));
  },

  async createMemory(input: CreateMemoryInput) {
    const created: MemoryEntry = {
      ...input,
      id: nextId('mem'),
      createdAt: new Date().toISOString(),
    };
    memoriesState = [created, ...memoriesState];
    return created;
  },

  async listChapters() {
    return [...chaptersState].sort((a, b) =>
      a.startDate.localeCompare(b.startDate),
    );
  },

  async createChapter(input: CreateChapterInput) {
    const created: LifeChapter = {
      ...input,
      id: nextId('ch'),
      isDefault: false,
    };
    chaptersState = [...chaptersState, created];
    return created;
  },

  async listWeeklyJournals() {
    return [...journalsState].sort((a, b) =>
      b.weekStartDate.localeCompare(a.weekStartDate),
    );
  },

  async saveWeeklyJournal(input: SaveWeeklyJournalInput) {
    const now = new Date().toISOString();
    const existingIndex = journalsState.findIndex(
      entry =>
        (input.id && entry.id === input.id) ||
        entry.weekStartDate === input.weekStartDate,
    );

    if (existingIndex >= 0) {
      const updated: WeeklyJournalEntry = {
        ...journalsState[existingIndex]!,
        ...input,
        id: journalsState[existingIndex]!.id,
        updatedAt: now,
      };
      journalsState = journalsState.map((entry, idx) =>
        idx === existingIndex ? updated : entry,
      );
      return updated;
    }

    const created: WeeklyJournalEntry = {
      ...input,
      id: nextId('wj'),
      updatedAt: now,
    };
    journalsState = [created, ...journalsState];
    return created;
  },

  async resetAllData() {
    profileState = {
      ...initialMockProfile,
      onboardingCompleted: false,
    };
    milestonesState = [];
    memoriesState = [];
    chaptersState = [...initialMockChapters.filter(c => c.isDefault)];
    journalsState = [];
  },
};
