"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listApiKeys = listApiKeys;
exports.createApiKey = createApiKey;
exports.updateApiKey = updateApiKey;
exports.deleteApiKey = deleteApiKey;
const jsonStore_1 = require("./jsonStore");
const FILE_NAME = 'apiKeys.json';
const DEFAULT_CATEGORY = '未分类';
const DEFAULT_DATA = {
    schemaVersion: 1,
    items: []
};
const createId = () => `k_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
const normalizeCategory = (value) => {
    if (typeof value !== 'string') {
        return DEFAULT_CATEGORY;
    }
    const trimmed = value.trim();
    return trimmed ? trimmed : DEFAULT_CATEGORY;
};
const normalizeItem = (item) => {
    let mutated = false;
    const category = normalizeCategory(item.category);
    if (category !== item.category) {
        mutated = true;
    }
    const normalized = {
        ...item,
        name: typeof item.name === 'string' ? item.name : '',
        website: typeof item.website === 'string' ? item.website : '',
        apiKey: typeof item.apiKey === 'string' ? item.apiKey : '',
        category
    };
    return { item: normalized, mutated };
};
async function listApiKeys(context) {
    const data = await (0, jsonStore_1.readJson)(context, FILE_NAME, DEFAULT_DATA);
    let mutated = false;
    const items = data.items.map((item) => {
        const result = normalizeItem(item);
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
async function createApiKey(context, name = '新建密钥') {
    const data = await (0, jsonStore_1.readJson)(context, FILE_NAME, DEFAULT_DATA);
    const now = new Date().toISOString();
    const item = {
        id: createId(),
        name,
        website: '',
        apiKey: '',
        category: DEFAULT_CATEGORY,
        createdAt: now,
        updatedAt: now
    };
    data.items.unshift(item);
    await (0, jsonStore_1.writeJson)(context, FILE_NAME, data);
    return item;
}
async function updateApiKey(context, id, updates) {
    const data = await (0, jsonStore_1.readJson)(context, FILE_NAME, DEFAULT_DATA);
    const index = data.items.findIndex((item) => item.id === id);
    if (index < 0) {
        return null;
    }
    const current = normalizeItem(data.items[index]).item;
    const now = new Date().toISOString();
    const updated = { ...current, updatedAt: now };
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
    await (0, jsonStore_1.writeJson)(context, FILE_NAME, data);
    return updated;
}
async function deleteApiKey(context, id) {
    const data = await (0, jsonStore_1.readJson)(context, FILE_NAME, DEFAULT_DATA);
    const nextItems = data.items.filter((item) => item.id !== id);
    if (nextItems.length === data.items.length) {
        return false;
    }
    data.items = nextItems;
    await (0, jsonStore_1.writeJson)(context, FILE_NAME, data);
    return true;
}
//# sourceMappingURL=apiKeyStore.js.map