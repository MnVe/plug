import * as vscode from 'vscode';
import { readJson, writeJson } from './jsonStore';

export type PlanItem = {
  id: string;
  text: string;
  details: string;
  done: boolean;
  createdAt: string;
  priority: number;
};

type PlanData = {
  schemaVersion: 2;
  daily: PlanItem[];
  weekly: PlanItem[];
};

const FILE_NAME = 'plans.json';

const DEFAULT_DATA: PlanData = {
  schemaVersion: 2,
  daily: [],
  weekly: []
};

const createId = () => `t_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
const DEFAULT_PRIORITY = 3;

const clampPriority = (value?: number): number => {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return DEFAULT_PRIORITY;
  }
  return Math.min(5, Math.max(1, Math.round(value)));
};

const normalizePlanItem = (
  item: Partial<PlanItem>,
  fallbackTimestamp: string,
  markUpdated: () => void
): PlanItem => {
  const text = typeof item.text === 'string' ? item.text : '';
  const details = typeof item.details === 'string' ? item.details : '';
  const done = Boolean(item.done);
  const createdAt = typeof item.createdAt === 'string' ? item.createdAt : fallbackTimestamp;
  const priority = clampPriority(item.priority);
  const id = typeof item.id === 'string' ? item.id : createId();

  if (
    item.details !== details ||
    item.createdAt !== createdAt ||
    item.priority !== priority ||
    item.id !== id
  ) {
    markUpdated();
  }

  return {
    id,
    text,
    details,
    done,
    createdAt,
    priority
  };
};

export async function getPlans(context: vscode.ExtensionContext): Promise<PlanData> {
  const raw = (await readJson(context, FILE_NAME, DEFAULT_DATA)) as Partial<PlanData>;
  const fallbackTimestamp = new Date().toISOString();
  let updated = raw.schemaVersion !== DEFAULT_DATA.schemaVersion;

  const markUpdated = () => {
    updated = true;
  };

  const normalizeList = (list?: Array<Partial<PlanItem>>): PlanItem[] => {
    if (!Array.isArray(list)) {
      markUpdated();
      return [];
    }
    return list.map((item) => normalizePlanItem(item, fallbackTimestamp, markUpdated));
  };

  const normalized: PlanData = {
    schemaVersion: 2,
    daily: normalizeList(raw.daily),
    weekly: normalizeList(raw.weekly)
  };

  if (updated) {
    await writeJson(context, FILE_NAME, normalized);
  }

  return normalized;
}

export async function addPlanItem(
  context: vscode.ExtensionContext,
  listType: 'daily' | 'weekly',
  text: string,
  details = '',
  priority?: number
): Promise<PlanItem> {
  const data = await getPlans(context);
  const item: PlanItem = {
    id: createId(),
    text,
    details,
    done: false,
    createdAt: new Date().toISOString(),
    priority: clampPriority(priority)
  };

  data[listType].unshift(item);
  await writeJson(context, FILE_NAME, data);
  return item;
}

export async function togglePlanItem(
  context: vscode.ExtensionContext,
  listType: 'daily' | 'weekly',
  id: string,
  done: boolean
): Promise<PlanItem | null> {
  const data = await getPlans(context);
  const index = data[listType].findIndex((item) => item.id === id);
  if (index < 0) {
    return null;
  }

  const updated = { ...data[listType][index], done };
  data[listType][index] = updated;
  await writeJson(context, FILE_NAME, data);
  return updated;
}

export async function deletePlanItem(
  context: vscode.ExtensionContext,
  listType: 'daily' | 'weekly',
  id: string
): Promise<boolean> {
  const data = await getPlans(context);
  const next = data[listType].filter((item) => item.id !== id);
  if (next.length === data[listType].length) {
    return false;
  }

  data[listType] = next;
  await writeJson(context, FILE_NAME, data);
  return true;
}
