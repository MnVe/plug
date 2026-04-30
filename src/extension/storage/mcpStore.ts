import * as vscode from 'vscode';
import { readJson, writeJson } from './jsonStore';

export type McpItem = {
  id: string;
  name: string;
  description: string;
  code: string;
  compilerType: string;
  example: string;
  createdAt: string;
  updatedAt: string;
};

type McpData = {
  schemaVersion: 1;
  items: McpItem[];
};

const FILE_NAME = 'mcp-items.json';

const DEFAULT_DATA: McpData = {
  schemaVersion: 1,
  items: []
};

const createId = () => `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

export async function listMcpItems(context: vscode.ExtensionContext): Promise<McpItem[]> {
  const data = await readJson(context, FILE_NAME, DEFAULT_DATA);
  return data.items;
}

export async function createMcpItem(
  context: vscode.ExtensionContext,
  name = '新建MCP'
): Promise<McpItem> {
  const data = await readJson(context, FILE_NAME, DEFAULT_DATA);
  const now = new Date().toISOString();
  const item: McpItem = {
    id: createId(),
    name,
    description: '',
    code: '',
    compilerType: '',
    example: '',
    createdAt: now,
    updatedAt: now
  };

  data.items.unshift(item);
  await writeJson(context, FILE_NAME, data);
  return item;
}

export async function updateMcpItem(
  context: vscode.ExtensionContext,
  id: string,
  updates: Partial<Omit<McpItem, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<McpItem | null> {
  const data = await readJson(context, FILE_NAME, DEFAULT_DATA);
  const index = data.items.findIndex((item) => item.id === id);
  if (index < 0) {
    return null;
  }

  const now = new Date().toISOString();
  const updated: McpItem = { ...data.items[index] };
  if (updates.name !== undefined) {
    updated.name = updates.name;
  }
  if (updates.description !== undefined) {
    updated.description = updates.description;
  }
  if (updates.code !== undefined) {
    updated.code = updates.code;
  }
  if (updates.compilerType !== undefined) {
    updated.compilerType = updates.compilerType;
  }
  if (updates.example !== undefined) {
    updated.example = updates.example;
  }
  updated.updatedAt = now;

  data.items[index] = updated;
  await writeJson(context, FILE_NAME, data);
  return updated;
}

export async function deleteMcpItem(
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
