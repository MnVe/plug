"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listSpecialInfos = listSpecialInfos;
exports.createSpecialInfo = createSpecialInfo;
exports.updateSpecialInfo = updateSpecialInfo;
exports.deleteSpecialInfo = deleteSpecialInfo;
exports.restoreSpecialInfoDetails = restoreSpecialInfoDetails;
exports.deleteSpecialInfoDetailsHistory = deleteSpecialInfoDetailsHistory;
const jsonStore_1 = require("./jsonStore");
const FILE_NAME = 'special-info.json';
const DEFAULT_DATA = {
    schemaVersion: 1,
    items: []
};
const createId = () => `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
const createHistoryId = () => `sh_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
const normalizeHistory = (history) => {
    if (!Array.isArray(history)) {
        return [];
    }
    return history.filter((item) => {
        return (item &&
            typeof item.id === 'string' &&
            typeof item.details === 'string' &&
            typeof item.updatedAt === 'string');
    });
};
const migrateSpecialInfoItem = (item) => {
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
const addHistoryEntry = (history, details, updatedAt) => {
    if (!details.trim()) {
        return history;
    }
    return [
        { id: createHistoryId(), details, updatedAt },
        ...history
    ];
};
async function listSpecialInfos(context) {
    const data = await (0, jsonStore_1.readJson)(context, FILE_NAME, DEFAULT_DATA);
    let mutated = false;
    const items = data.items.map((item) => {
        const result = migrateSpecialInfoItem(item);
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
async function createSpecialInfo(context, name = '新建信息') {
    const data = await (0, jsonStore_1.readJson)(context, FILE_NAME, DEFAULT_DATA);
    const now = new Date().toISOString();
    const item = {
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
    await (0, jsonStore_1.writeJson)(context, FILE_NAME, data);
    return item;
}
async function updateSpecialInfo(context, id, updates) {
    const data = await (0, jsonStore_1.readJson)(context, FILE_NAME, DEFAULT_DATA);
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
    const updated = { ...current };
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
    await (0, jsonStore_1.writeJson)(context, FILE_NAME, data);
    return updated;
}
async function deleteSpecialInfo(context, id) {
    const data = await (0, jsonStore_1.readJson)(context, FILE_NAME, DEFAULT_DATA);
    const nextItems = data.items.filter((item) => item.id !== id);
    if (nextItems.length === data.items.length) {
        return false;
    }
    data.items = nextItems;
    await (0, jsonStore_1.writeJson)(context, FILE_NAME, data);
    return true;
}
async function restoreSpecialInfoDetails(context, id, historyId) {
    const data = await (0, jsonStore_1.readJson)(context, FILE_NAME, DEFAULT_DATA);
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
    const updated = {
        ...current,
        details: target.details,
        detailsHistory: nextHistory,
        updatedAt: now
    };
    data.items[index] = updated;
    await (0, jsonStore_1.writeJson)(context, FILE_NAME, data);
    return updated;
}
async function deleteSpecialInfoDetailsHistory(context, id, historyId) {
    const data = await (0, jsonStore_1.readJson)(context, FILE_NAME, DEFAULT_DATA);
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
    const updated = {
        ...current,
        detailsHistory: nextHistory
    };
    data.items[index] = updated;
    await (0, jsonStore_1.writeJson)(context, FILE_NAME, data);
    return updated;
}
//# sourceMappingURL=specialInfoStore.js.map