"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPlans = getPlans;
exports.addPlanItem = addPlanItem;
exports.togglePlanItem = togglePlanItem;
exports.deletePlanItem = deletePlanItem;
const jsonStore_1 = require("./jsonStore");
const FILE_NAME = 'plans.json';
const DEFAULT_DATA = {
    schemaVersion: 2,
    daily: [],
    weekly: []
};
const createId = () => `t_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
const DEFAULT_PRIORITY = 3;
const clampPriority = (value) => {
    if (typeof value !== 'number' || Number.isNaN(value)) {
        return DEFAULT_PRIORITY;
    }
    return Math.min(5, Math.max(1, Math.round(value)));
};
const normalizePlanItem = (item, fallbackTimestamp, markUpdated) => {
    const text = typeof item.text === 'string' ? item.text : '';
    const details = typeof item.details === 'string' ? item.details : '';
    const done = Boolean(item.done);
    const createdAt = typeof item.createdAt === 'string' ? item.createdAt : fallbackTimestamp;
    const priority = clampPriority(item.priority);
    const id = typeof item.id === 'string' ? item.id : createId();
    if (item.details !== details ||
        item.createdAt !== createdAt ||
        item.priority !== priority ||
        item.id !== id) {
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
async function getPlans(context) {
    const raw = (await (0, jsonStore_1.readJson)(context, FILE_NAME, DEFAULT_DATA));
    const fallbackTimestamp = new Date().toISOString();
    let updated = raw.schemaVersion !== DEFAULT_DATA.schemaVersion;
    const markUpdated = () => {
        updated = true;
    };
    const normalizeList = (list) => {
        if (!Array.isArray(list)) {
            markUpdated();
            return [];
        }
        return list.map((item) => normalizePlanItem(item, fallbackTimestamp, markUpdated));
    };
    const normalized = {
        schemaVersion: 2,
        daily: normalizeList(raw.daily),
        weekly: normalizeList(raw.weekly)
    };
    if (updated) {
        await (0, jsonStore_1.writeJson)(context, FILE_NAME, normalized);
    }
    return normalized;
}
async function addPlanItem(context, listType, text, details = '', priority) {
    const data = await getPlans(context);
    const item = {
        id: createId(),
        text,
        details,
        done: false,
        createdAt: new Date().toISOString(),
        priority: clampPriority(priority)
    };
    data[listType].unshift(item);
    await (0, jsonStore_1.writeJson)(context, FILE_NAME, data);
    return item;
}
async function togglePlanItem(context, listType, id, done) {
    const data = await getPlans(context);
    const index = data[listType].findIndex((item) => item.id === id);
    if (index < 0) {
        return null;
    }
    const updated = { ...data[listType][index], done };
    data[listType][index] = updated;
    await (0, jsonStore_1.writeJson)(context, FILE_NAME, data);
    return updated;
}
async function deletePlanItem(context, listType, id) {
    const data = await getPlans(context);
    const next = data[listType].filter((item) => item.id !== id);
    if (next.length === data[listType].length) {
        return false;
    }
    data[listType] = next;
    await (0, jsonStore_1.writeJson)(context, FILE_NAME, data);
    return true;
}
//# sourceMappingURL=planStore.js.map