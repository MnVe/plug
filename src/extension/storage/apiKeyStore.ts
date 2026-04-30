import * as vscode from 'vscode';
import { readJson, writeJson } from './jsonStore';

export type ApiKeyItem = {
  id: string;
  name: string;
  website: string;
  apiKey: string;
  category: string;
  createdAt: string;
  updatedAt: string;
};

type ApiKeyData = {
  schemaVersion: 1;
  items: ApiKeyItem[];
};

const FILE_NAME = 'apiKeys.json';
const DEFAULT_CATEGORY = '未分类';

const DEFAULT_DATA: ApiKeyData = {
  schemaVersion: 1,
  items: []
};

const createId = () => `k_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

const normalizeCategory = (value: string | undefined): string => {
  if (typeof value !== 'string') {
    return DEFAULT_CATEGORY;
  }
  const trimmed = value.trim();
  return trimmed ? trimmed : DEFAULT_CATEGORY;
};

const normalizeItem = (item: ApiKeyItem): { item: ApiKeyItem; mutated: boolean } => {
  let mutated = false;
  const category = normalizeCategory(item.category);
  if (category !== item.category) {
    mutated = true;
  }

  const normalized: ApiKeyItem = {
    ...item,
    name: typeof item.name === 'string' ? item.name : '',
    website: typeof item.website === 'string' ? item.website : '',
    apiKey: typeof item.apiKey === 'string' ? item.apiKey : '',
    category
  };

  return { item: normalized, mutated };
};

export async function listApiKeys(
  context: vscode.ExtensionContext
): Promise<ApiKeyItem[]> {
  const data = await readJson(context, FILE_NAME, DEFAULT_DATA);
  let mutated = false;
  const items = data.items.map((item) => {
    const result = normalizeItem(item);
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

export async function createApiKey(
  context: vscode.ExtensionContext,
  name = '新建密钥'
): Promise<ApiKeyItem> {
  const data = await readJson(context, FILE_NAME, DEFAULT_DATA);
  const now = new Date().toISOString();
  const item: ApiKeyItem = {
    id: createId(),
    name,
    website: '',
    apiKey: '',
    category: DEFAULT_CATEGORY,
    createdAt: now,
    updatedAt: now
  };

  data.items.unshift(item);
  await writeJson(context, FILE_NAME, data);
  return item;
}

export async function updateApiKey(
  context: vscode.ExtensionContext,
  id: string,
  updates: Partial<Pick<ApiKeyItem, 'name' | 'website' | 'apiKey' | 'category'>>
): Promise<ApiKeyItem | null> {
  const data = await readJson(context, FILE_NAME, DEFAULT_DATA);
  const index = data.items.findIndex((item) => item.id === id);
  if (index < 0) {
    return null;
  }

  const current = normalizeItem(data.items[index]).item;
  const now = new Date().toISOString();
  const updated: ApiKeyItem = { ...current, updatedAt: now };

  if (updates.name !== undefined) {
    updated.name = updates.name;
  }
  if (updates.website !== undefined) {
    updated.website = updates.website;
  }
  if (updates.apiKey !== undefined) {
    updated.apiKey = updates.apiKey;
  }
  if (updates.category !== undefined) {
    updated.category = normalizeCategory(updates.category);
  }

  data.items[index] = updated;
  await writeJson(context, FILE_NAME, data);
  return updated;
}

export async function deleteApiKey(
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
