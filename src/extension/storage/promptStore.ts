import * as vscode from 'vscode';
import { readJson, writeJson } from './jsonStore';

export type PromptHistoryItem = {
  id: string;
  content: string;
  updatedAt: string;
};

export type PromptItem = {
  id: string;
  title: string;
  category: string;
  content: string;
  history?: PromptHistoryItem[];
  previousContent?: string;
  previousUpdatedAt?: string;
  createdAt: string;
  updatedAt: string;
};

type PromptData = {
  schemaVersion: 1;
  items: PromptItem[];
};

const FILE_NAME = 'prompts.json';
const DEFAULT_CATEGORY = '未分类';

const DEFAULT_DATA: PromptData = {
  schemaVersion: 1,
  items: []
};

const createId = () => `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
const createHistoryId = () =>
  `h_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

const normalizeCategory = (value: string | undefined): string => {
  if (typeof value !== 'string') {
    return DEFAULT_CATEGORY;
  }
  const trimmed = value.trim();
  return trimmed ? trimmed : DEFAULT_CATEGORY;
};

const normalizeHistory = (history: PromptHistoryItem[] | undefined): PromptHistoryItem[] => {
  if (!Array.isArray(history)) {
    return [];
  }

  return history.filter((item) => {
    return (
      item &&
      typeof item.id === 'string' &&
      typeof item.content === 'string' &&
      typeof item.updatedAt === 'string'
    );
  });
};

const migratePromptItem = (item: PromptItem): { item: PromptItem; mutated: boolean } => {
  let mutated = false;
  const history = normalizeHistory(item.history);
  if (!Array.isArray(item.history)) {
    mutated = true;
  }

  const category = normalizeCategory(item.category);
  if (category !== item.category) {
    mutated = true;
  }

  if (item.previousContent?.trim()) {
    const updatedAt = item.previousUpdatedAt ?? item.updatedAt;
    const exists = history.some(
      (entry) => entry.content === item.previousContent && entry.updatedAt === updatedAt
    );
    if (!exists) {
      history.unshift({
        id: createHistoryId(),
        content: item.previousContent,
        updatedAt
      });
    }
    mutated = true;
  }

  if (item.previousContent !== undefined || item.previousUpdatedAt !== undefined) {
    mutated = true;
  }

  const { previousContent, previousUpdatedAt, ...rest } = item;
  return {
    item: {
      ...rest,
      category,
      history
    },
    mutated
  };
};

const addHistoryEntry = (
  history: PromptHistoryItem[],
  content: string,
  updatedAt: string
): PromptHistoryItem[] => {
  if (!content.trim()) {
    return history;
  }
  const entry: PromptHistoryItem = {
    id: createHistoryId(),
    content,
    updatedAt
  };
  return [entry, ...history];
};

export async function listPrompts(
  context: vscode.ExtensionContext
): Promise<PromptItem[]> {
  const data = await readJson(context, FILE_NAME, DEFAULT_DATA);
  let mutated = false;
  const items = data.items.map((item) => {
    const result = migratePromptItem(item);
    if (result.mutated) {
      mutated = true;
    }
    return result.item;
  });

  if (mutated) {
    await writeJson(context, FILE_NAME, { ...data, items });
  }

  return items;
}

export async function createPrompt(
  context: vscode.ExtensionContext,
  title = '新建提示词'
): Promise<PromptItem> {
  const data = await readJson(context, FILE_NAME, DEFAULT_DATA);
  const now = new Date().toISOString();
  const item: PromptItem = {
    id: createId(),
    title,
    category: DEFAULT_CATEGORY,
    content: '',
    history: [],
    createdAt: now,
    updatedAt: now
  };

  data.items.unshift(item);
  await writeJson(context, FILE_NAME, data);
  return item;
}

export async function updatePrompt(
  context: vscode.ExtensionContext,
  id: string,
  updates: Partial<Pick<PromptItem, 'title' | 'content' | 'category'>>
): Promise<PromptItem | null> {
  const data = await readJson(context, FILE_NAME, DEFAULT_DATA);
  const index = data.items.findIndex((item) => item.id === id);
  if (index < 0) {
    return null;
  }

  const normalized = migratePromptItem(data.items[index]);
  if (normalized.mutated) {
    data.items[index] = normalized.item;
  }

  const now = new Date().toISOString();
  const current = data.items[index];
  let history = normalizeHistory(current.history);
  const updated: PromptItem = { ...current };
  if (updates.title !== undefined) {
    updated.title = updates.title;
  }
  if (updates.category !== undefined) {
    updated.category = normalizeCategory(updates.category);
  }
  if (updates.content !== undefined) {
    if (updates.content !== current.content) {
      history = addHistoryEntry(history, current.content, current.updatedAt);
    }
    updated.content = updates.content;
  }
  updated.history = history;
  updated.updatedAt = now;

  data.items[index] = updated;
  await writeJson(context, FILE_NAME, data);
  return updated;
}

export async function restorePromptHistoryEntry(
  context: vscode.ExtensionContext,
  id: string,
  historyId: string
): Promise<PromptItem | null> {
  const data = await readJson(context, FILE_NAME, DEFAULT_DATA);
  const index = data.items.findIndex((item) => item.id === id);
  if (index < 0) {
    return null;
  }

  const normalized = migratePromptItem(data.items[index]);
  if (normalized.mutated) {
    data.items[index] = normalized.item;
  }

  const current = data.items[index];
  const history = normalizeHistory(current.history);
  const target = history.find((entry) => entry.id === historyId);
  if (!target) {
    return null;
  }

  let nextHistory = history.filter((entry) => entry.id !== historyId);
  if (current.content !== target.content) {
    nextHistory = addHistoryEntry(nextHistory, current.content, current.updatedAt);
  }

  const now = new Date().toISOString();
  const updated: PromptItem = {
    ...current,
    content: target.content,
    history: nextHistory,
    updatedAt: now
  };

  data.items[index] = updated;
  await writeJson(context, FILE_NAME, data);
  return updated;
}

export async function deletePromptHistoryEntry(
  context: vscode.ExtensionContext,
  id: string,
  historyId: string
): Promise<PromptItem | null> {
  const data = await readJson(context, FILE_NAME, DEFAULT_DATA);
  const index = data.items.findIndex((item) => item.id === id);
  if (index < 0) {
    return null;
  }

  const normalized = migratePromptItem(data.items[index]);
  if (normalized.mutated) {
    data.items[index] = normalized.item;
  }

  const current = data.items[index];
  const history = normalizeHistory(current.history);
  const nextHistory = history.filter((entry) => entry.id !== historyId);
  if (nextHistory.length === history.length) {
    return null;
  }

  const updated: PromptItem = {
    ...current,
    history: nextHistory
  };

  data.items[index] = updated;
  await writeJson(context, FILE_NAME, data);
  return updated;
}

export async function deletePrompt(
  context: vscode.ExtensionContext,
  id: string
): Promise<boolean> {
  const data = await readJson(context, FILE_NAME, DEFAULT_DATA);
  const nextItems = data.items.filter((item) => item.id !== id);
  if (nextItems.length === data.items.length) {
    return false;
  }

  data.items = nextItems;
  await writeJson(context, FILE_NAME, data);
  return true;
}
