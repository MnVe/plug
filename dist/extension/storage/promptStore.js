"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listPrompts = listPrompts;
exports.createPrompt = createPrompt;
exports.updatePrompt = updatePrompt;
exports.restorePromptHistoryEntry = restorePromptHistoryEntry;
exports.deletePromptHistoryEntry = deletePromptHistoryEntry;
exports.deletePrompt = deletePrompt;
const jsonStore_1 = require("./jsonStore");
const FILE_NAME = 'prompts.json';
const DEFAULT_CATEGORY = '未分类';
const DEFAULT_DATA = {
    schemaVersion: 1,
    items: []
};
const createId = () => `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
const createHistoryId = () => `h_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
const normalizeCategory = (value) => {
    if (typeof value !== 'string') {
        return DEFAULT_CATEGORY;
    }
    const trimmed = value.trim();
    return trimmed ? trimmed : DEFAULT_CATEGORY;
};
const normalizeHistory = (history) => {
    if (!Array.isArray(history)) {
        return [];
    }
    return history.filter((item) => {
        return (item &&
            typeof item.id === 'string' &&
            typeof item.content === 'string' &&
            typeof item.updatedAt === 'string');
    });
};
const migratePromptItem = (item) => {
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
        const exists = history.some((entry) => entry.content === item.previousContent && entry.updatedAt === updatedAt);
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
const addHistoryEntry = (history, content, updatedAt) => {
    if (!content.trim()) {
        return history;
    }
    const entry = {
        id: createHistoryId(),
        content,
        updatedAt
    };
    return [entry, ...history];
};
async function listPrompts(context) {
    const data = await (0, jsonStore_1.readJson)(context, FILE_NAME, DEFAULT_DATA);
    let mutated = false;
    const items = data.items.map((item) => {
        const result = migratePromptItem(item);
        if (result.mutated) {
            mutated = true;
        }
        return result.item;
    });
    if (mutated) {
        await (0, jsonStore_1.writeJson)(context, FILE_NAME, { ...data, items });
    }
    return items;
}
async function createPrompt(context, title = '新建提示词') {
    const data = await (0, jsonStore_1.readJson)(context, FILE_NAME, DEFAULT_DATA);
    const now = new Date().toISOString();
    const item = {
        id: createId(),
        title,
        category: DEFAULT_CATEGORY,
        content: '',
        history: [],
        createdAt: now,
        updatedAt: now
    };
    data.items.unshift(item);
    await (0, jsonStore_1.writeJson)(context, FILE_NAME, data);
    return item;
}
async function updatePrompt(context, id, updates) {
    const data = await (0, jsonStore_1.readJson)(context, FILE_NAME, DEFAULT_DATA);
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
    const updated = { ...current };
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
    await (0, jsonStore_1.writeJson)(context, FILE_NAME, data);
    return updated;
}
async function restorePromptHistoryEntry(context, id, historyId) {
    const data = await (0, jsonStore_1.readJson)(context, FILE_NAME, DEFAULT_DATA);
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
    const updated = {
        ...current,
        content: target.content,
        history: nextHistory,
        updatedAt: now
    };
    data.items[index] = updated;
    await (0, jsonStore_1.writeJson)(context, FILE_NAME, data);
    return updated;
}
async function deletePromptHistoryEntry(context, id, historyId) {
    const data = await (0, jsonStore_1.readJson)(context, FILE_NAME, DEFAULT_DATA);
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
    const updated = {
        ...current,
        history: nextHistory
    };
    data.items[index] = updated;
    await (0, jsonStore_1.writeJson)(context, FILE_NAME, data);
    return updated;
}
async function deletePrompt(context, id) {
    const data = await (0, jsonStore_1.readJson)(context, FILE_NAME, DEFAULT_DATA);
    const nextItems = data.items.filter((item) => item.id !== id);
    if (nextItems.length === data.items.length) {
        return false;
    }
    data.items = nextItems;
    await (0, jsonStore_1.writeJson)(context, FILE_NAME, data);
    return true;
}
//# sourceMappingURL=promptStore.js.map