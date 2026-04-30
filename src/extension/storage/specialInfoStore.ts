import * as vscode from 'vscode';
import { readJson, writeJson } from './jsonStore';

export type SpecialInfoHistoryItem = {
  id: string;
  details: string;
  updatedAt: string;
};

export type SpecialInfoItem = {
  id: string;
  name: string;
  details: string;
  info1: string;
  info2: string;
  info3: string;
  detailsHistory?: SpecialInfoHistoryItem[];
  createdAt: string;
  updatedAt: string;
};

type SpecialInfoData = {
  schemaVersion: 1;
  items: SpecialInfoItem[];
};

const FILE_NAME = 'special-info.json';

const DEFAULT_DATA: SpecialInfoData = {
  schemaVersion: 1,
  items: []
};

const createId = () => `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
const createHistoryId = () =>
  `sh_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

const normalizeHistory = (
  history: SpecialInfoHistoryItem[] | undefined
): SpecialInfoHistoryItem[] => {
  if (!Array.isArray(history)) {
    return [];
  }

  return history.filter((item) => {
    return (
      item &&
      typeof item.id === 'string' &&
      typeof item.details === 'string' &&
      typeof item.updatedAt === 'string'
    );
  });
};

const migrateSpecialInfoItem = (
  item: SpecialInfoItem
): { item: SpecialInfoItem; mutated: boolean } => {
  let mutated = false;
  const history = normalizeHistory(item.detailsHistory);
  if (!Array.isArray(item.detailsHistory)) {
    mutated = true;
  }

  if (item.detailsHistory !== undefined && item.detailsHistory !== history) {
    mutated = true;
  }

  return {
    item: {
      ...item,
      detailsHistory: history
    },
    mutated
  };
};

const addHistoryEntry = (
  history: SpecialInfoHistoryItem[],
  details: string,
  updatedAt: string
): SpecialInfoHistoryItem[] => {
  if (!details.trim()) {
    return history;
  }
  return [
    { id: createHistoryId(), details, updatedAt },
    ...history
  ];
};

export async function listSpecialInfos(
  context: vscode.ExtensionContext
): Promise<SpecialInfoItem[]> {
  const data = await readJson(context, FILE_NAME, DEFAULT_DATA);
  let mutated = false;
  const items = data.items.map((item) => {
    const result = migrateSpecialInfoItem(item);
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

export async function createSpecialInfo(
  context: vscode.ExtensionContext,
  name = '新建信息'
): Promise<SpecialInfoItem> {
  const data = await readJson(context, FILE_NAME, DEFAULT_DATA);
  const now = new Date().toISOString();
  const item: SpecialInfoItem = {
    id: createId(),
    name,
    details: '',
    info1: '',
    info2: '',
    info3: '',
    detailsHistory: [],
    createdAt: now,
    updatedAt: now
  };

  data.items.unshift(item);
  await writeJson(context, FILE_NAME, data);
  return item;
}

export async function updateSpecialInfo(
  context: vscode.ExtensionContext,
  id: string,
  updates: Partial<Omit<SpecialInfoItem, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<SpecialInfoItem | null> {
  const data = await readJson(context, FILE_NAME, DEFAULT_DATA);
  const index = data.items.findIndex((item) => item.id === id);
  if (index < 0) {
    return null;
  }

  const normalized = migrateSpecialInfoItem(data.items[index]);
  if (normalized.mutated) {
    data.items[index] = normalized.item;
  }

  const now = new Date().toISOString();
  const current = data.items[index];
  let detailsHistory = normalizeHistory(current.detailsHistory);
  const updated: SpecialInfoItem = { ...current };
  if (updates.name !== undefined) {
    updated.name = updates.name;
  }
  if (updates.details !== undefined) {
    if (updates.details !== current.details) {
      detailsHistory = addHistoryEntry(detailsHistory, current.details, current.updatedAt);
    }
    updated.details = updates.details;
  }
  if (updates.info1 !== undefined) {
    updated.info1 = updates.info1;
  }
  if (updates.info2 !== undefined) {
    updated.info2 = updates.info2;
  }
  if (updates.info3 !== undefined) {
    updated.info3 = updates.info3;
  }
  updated.detailsHistory = detailsHistory;
  updated.updatedAt = now;

  data.items[index] = updated;
  await writeJson(context, FILE_NAME, data);
  return updated;
}

export async function deleteSpecialInfo(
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

export async function restoreSpecialInfoDetails(
  context: vscode.ExtensionContext,
  id: string,
  historyId: string
): Promise<SpecialInfoItem | null> {
  const data = await readJson(context, FILE_NAME, DEFAULT_DATA);
  const index = data.items.findIndex((item) => item.id === id);
  if (index < 0) {
    return null;
  }

  const normalized = migrateSpecialInfoItem(data.items[index]);
  if (normalized.mutated) {
    data.items[index] = normalized.item;
  }

  const current = data.items[index];
  const history = normalizeHistory(current.detailsHistory);
  const target = history.find((entry) => entry.id === historyId);
  if (!target) {
    return null;
  }

  let nextHistory = history.filter((entry) => entry.id !== historyId);
  if (current.details !== target.details) {
    nextHistory = addHistoryEntry(nextHistory, current.details, current.updatedAt);
  }

  const now = new Date().toISOString();
  const updated: SpecialInfoItem = {
    ...current,
    details: target.details,
    detailsHistory: nextHistory,
    updatedAt: now
  };

  data.items[index] = updated;
  await writeJson(context, FILE_NAME, data);
  return updated;
}

export async function deleteSpecialInfoDetailsHistory(
  context: vscode.ExtensionContext,
  id: string,
  historyId: string
): Promise<SpecialInfoItem | null> {
  const data = await readJson(context, FILE_NAME, DEFAULT_DATA);
  const index = data.items.findIndex((item) => item.id === id);
  if (index < 0) {
    return null;
  }

  const normalized = migrateSpecialInfoItem(data.items[index]);
  if (normalized.mutated) {
    data.items[index] = normalized.item;
  }

  const current = data.items[index];
  const history = normalizeHistory(current.detailsHistory);
  const nextHistory = history.filter((entry) => entry.id !== historyId);
  if (nextHistory.length === history.length) {
    return null;
  }

  const updated: SpecialInfoItem = {
    ...current,
    detailsHistory: nextHistory
  };

  data.items[index] = updated;
  await writeJson(context, FILE_NAME, data);
  return updated;
}
