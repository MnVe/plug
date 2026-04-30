"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listMcpItems = listMcpItems;
exports.createMcpItem = createMcpItem;
exports.updateMcpItem = updateMcpItem;
exports.deleteMcpItem = deleteMcpItem;
const jsonStore_1 = require("./jsonStore");
const FILE_NAME = 'mcp-items.json';
const DEFAULT_DATA = {
    schemaVersion: 1,
    items: []
};
const createId = () => `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
async function listMcpItems(context) {
    const data = await (0, jsonStore_1.readJson)(context, FILE_NAME, DEFAULT_DATA);
    return data.items;
}
async function createMcpItem(context, name = '新建MCP') {
    const data = await (0, jsonStore_1.readJson)(context, FILE_NAME, DEFAULT_DATA);
    const now = new Date().toISOString();
    const item = {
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
    await (0, jsonStore_1.writeJson)(context, FILE_NAME, data);
    return item;
}
async function updateMcpItem(context, id, updates) {
    const data = await (0, jsonStore_1.readJson)(context, FILE_NAME, DEFAULT_DATA);
    const index = data.items.findIndex((item) => item.id === id);
    if (index < 0) {
        return null;
    }
    const now = new Date().toISOString();
    const updated = { ...data.items[index] };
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
    await (0, jsonStore_1.writeJson)(context, FILE_NAME, data);
    return updated;
}
async function deleteMcpItem(context, id) {
    const data = await (0, jsonStore_1.readJson)(context, FILE_NAME, DEFAULT_DATA);
    const nextItems = data.items.filter((item) => item.id !== id);
    if (nextItems.length === data.items.length) {
        return false;
    }
    data.items = nextItems;
    await (0, jsonStore_1.writeJson)(context, FILE_NAME, data);
    return true;
}
//# sourceMappingURL=mcpStore.js.map