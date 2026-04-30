"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.SidebarProvider = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const vscode = __importStar(require("vscode"));
const promptStore_1 = require("./storage/promptStore");
const planStore_1 = require("./storage/planStore");
const specialInfoStore_1 = require("./storage/specialInfoStore");
const mcpStore_1 = require("./storage/mcpStore");
const apiKeyStore_1 = require("./storage/apiKeyStore");
const spark_1 = require("./services/spark");
const niutrans_1 = require("./services/niutrans");
const settings_1 = require("./services/settings");
const WEBVIEW_ROOT = ['dist', 'webview'];
const stripCodeFences = (value) => value.replace(/```[a-zA-Z0-9_-]*\s*([\s\S]*?)```/g, '$1').trim();
const normalizeMcpDescription = (raw) => {
    let text = stripCodeFences(raw);
    text = text.replace(/^\s*(优化后的提示词|提示词|功能描述|描述)[:：]\s*/i, '');
    text = text.replace(/^[“”"']+|[“”"']+$/g, '').trim();
    if (!text) {
        throw new Error('模型未返回功能描述');
    }
    if (/(核心需求|约束条件|示例参考|技术规范|特别说明)/.test(text)) {
        throw new Error('模型返回了提示词模板，请重试');
    }
    return text;
};
const normalizeMcpExample = (raw) => {
    const text = stripCodeFences(raw);
    const first = text.indexOf('{');
    const last = text.lastIndexOf('}');
    if (first < 0 || last <= first) {
        throw new Error('模型未返回有效 JSON 示例');
    }
    const candidate = text.slice(first, last + 1);
    try {
        const parsed = JSON.parse(candidate);
        return JSON.stringify(parsed, null, 2);
    }
    catch (error) {
        throw new Error('模型返回的示例不是有效 JSON');
    }
};
class SidebarProvider {
    constructor(context) {
        this.context = context;
        this.extensionUri = context.extensionUri;
    }
    resolveWebviewView(webviewView) {
        this.view = webviewView;
        const webview = webviewView.webview;
        webview.options = {
            enableScripts: true,
            localResourceRoots: [vscode.Uri.joinPath(this.extensionUri, ...WEBVIEW_ROOT)]
        };
        webviewView.webview.html = this.getWebviewHtml(webview);
        webviewView.onDidDispose(() => {
            this.view = undefined;
        });
        webview.onDidReceiveMessage((message) => {
            void this.handleMessage(webview, message);
        });
    }
    async show() {
        if (this.view) {
            this.view.show?.(true);
            return;
        }
        await vscode.commands.executeCommand('workbench.view.extension.workflowBox');
    }
    async handleMessage(webview, message) {
        if (!message || typeof message !== 'object') {
            return;
        }
        try {
            switch (message.command) {
                case 'webviewReady': {
                    const settings = (0, settings_1.getSettings)();
                    const prompts = await (0, promptStore_1.listPrompts)(this.context);
                    const plansData = await (0, planStore_1.getPlans)(this.context);
                    const plans = { daily: plansData.daily, weekly: plansData.weekly };
                    const specialInfos = await (0, specialInfoStore_1.listSpecialInfos)(this.context);
                    const mcpItems = await (0, mcpStore_1.listMcpItems)(this.context);
                    const apiKeys = await (0, apiKeyStore_1.listApiKeys)(this.context);
                    webview.postMessage({
                        command: 'boot',
                        payload: {
                            prompts,
                            plans,
                            specialInfos,
                            mcpItems,
                            apiKeys,
                            settings,
                            settingsSummary: (0, settings_1.getSettingsSummary)(settings)
                        }
                    });
                    break;
                }
                case 'apikey.create': {
                    const name = message.payload?.name || '新建密钥';
                    const created = await (0, apiKeyStore_1.createApiKey)(this.context, name);
                    const items = await (0, apiKeyStore_1.listApiKeys)(this.context);
                    webview.postMessage({ command: 'apikey.updated', payload: { items } });
                    webview.postMessage({ command: 'apikey.created', payload: { id: created.id } });
                    break;
                }
                case 'apikey.update': {
                    const id = message.payload?.id;
                    if (!id) {
                        return;
                    }
                    await (0, apiKeyStore_1.updateApiKey)(this.context, id, {
                        name: message.payload?.name,
                        website: message.payload?.website,
                        apiKey: message.payload?.apiKey,
                        category: message.payload?.category
                    });
                    const items = await (0, apiKeyStore_1.listApiKeys)(this.context);
                    webview.postMessage({ command: 'apikey.updated', payload: { items } });
                    break;
                }
                case 'apikey.delete': {
                    const id = message.payload?.id;
                    if (!id) {
                        return;
                    }
                    await (0, apiKeyStore_1.deleteApiKey)(this.context, id);
                    const items = await (0, apiKeyStore_1.listApiKeys)(this.context);
                    webview.postMessage({ command: 'apikey.updated', payload: { items } });
                    break;
                }
                case 'settings.update': {
                    const updates = (message.payload ?? {});
                    const settings = await (0, settings_1.updateSettings)({
                        niutransAppId: updates.niutransAppId ?? undefined,
                        niutransApiKey: updates.niutransApiKey ?? undefined,
                        niutransDefaultFrom: updates.niutransDefaultFrom ?? undefined,
                        niutransDefaultTo: updates.niutransDefaultTo ?? undefined,
                        sparkMode: updates.sparkMode ?? undefined,
                        sparkAppId: updates.sparkAppId ?? undefined,
                        sparkApiKey: updates.sparkApiKey ?? undefined,
                        sparkApiSecret: updates.sparkApiSecret ?? undefined,
                        sparkAssistantId: updates.sparkAssistantId ?? undefined,
                        sparkDomain: updates.sparkDomain ?? undefined,
                        sparkTemperature: updates.sparkTemperature ?? undefined,
                        sparkTopK: updates.sparkTopK ?? undefined,
                        sparkMaxTokens: updates.sparkMaxTokens ?? undefined
                    });
                    webview.postMessage({
                        command: 'settings.updated',
                        payload: {
                            settings,
                            settingsSummary: (0, settings_1.getSettingsSummary)(settings)
                        }
                    });
                    break;
                }
                case 'prompt.create': {
                    const title = message.payload?.title || '新建提示词';
                    const created = await (0, promptStore_1.createPrompt)(this.context, title);
                    const prompts = await (0, promptStore_1.listPrompts)(this.context);
                    webview.postMessage({ command: 'prompts.updated', payload: { prompts } });
                    webview.postMessage({ command: 'prompt.created', payload: { id: created.id } });
                    break;
                }
                case 'prompt.seed': {
                    const seeds = [
                        {
                            title: '需求澄清模板',
                            category: '需求',
                            content: '你是需求澄清助手。请根据我提供的需求描述，输出：\n1. 背景\n2. 目标\n3. 约束\n4. 里程碑\n5. 风险与依赖\n\n要求：内容简洁、可执行。'
                        },
                        {
                            title: '代码评审清单',
                            category: '代码审查',
                            content: '请从以下维度审查代码并给出问题与建议：\n- 功能正确性\n- 边界条件\n- 性能与复杂度\n- 可维护性\n- 安全性\n\n输出格式：问题点 + 建议。'
                        }
                    ];
                    for (const seed of seeds) {
                        const created = await (0, promptStore_1.createPrompt)(this.context, seed.title);
                        await (0, promptStore_1.updatePrompt)(this.context, created.id, {
                            category: seed.category,
                            content: seed.content
                        });
                    }
                    const prompts = await (0, promptStore_1.listPrompts)(this.context);
                    webview.postMessage({ command: 'prompts.updated', payload: { prompts } });
                    break;
                }
                case 'prompt.update': {
                    const id = message.payload?.id;
                    if (!id) {
                        return;
                    }
                    const title = message.payload?.title;
                    const category = message.payload?.category;
                    const content = message.payload?.content;
                    await (0, promptStore_1.updatePrompt)(this.context, id, { title, category, content });
                    const prompts = await (0, promptStore_1.listPrompts)(this.context);
                    webview.postMessage({ command: 'prompts.updated', payload: { prompts } });
                    break;
                }
                case 'prompt.delete': {
                    const id = message.payload?.id;
                    if (!id) {
                        return;
                    }
                    await (0, promptStore_1.deletePrompt)(this.context, id);
                    const prompts = await (0, promptStore_1.listPrompts)(this.context);
                    webview.postMessage({ command: 'prompts.updated', payload: { prompts } });
                    break;
                }
                case 'prompt.history.delete': {
                    const id = message.payload?.id;
                    const historyId = message.payload?.historyId;
                    if (!id || !historyId) {
                        return;
                    }
                    await (0, promptStore_1.deletePromptHistoryEntry)(this.context, id, historyId);
                    const prompts = await (0, promptStore_1.listPrompts)(this.context);
                    webview.postMessage({ command: 'prompts.updated', payload: { prompts } });
                    break;
                }
                case 'prompt.optimize': {
                    const id = message.payload?.id;
                    const content = message.payload?.content;
                    if (!id || !content) {
                        return;
                    }
                    const settings = (0, settings_1.getSettings)();
                    const instruction = '你是一名专业提示词优化助手。请在不改变意图的前提下，优化以下提示词的结构、约束与清晰度，并输出优化后的完整提示词：';
                    const optimized = await (0, spark_1.callSparkAssistant)(settings, `${instruction}\n\n${content}`);
                    await (0, promptStore_1.updatePrompt)(this.context, id, { content: optimized });
                    const prompts = await (0, promptStore_1.listPrompts)(this.context);
                    webview.postMessage({ command: 'prompts.updated', payload: { prompts } });
                    webview.postMessage({ command: 'prompt.optimized', payload: { id } });
                    break;
                }
                case 'prompt.restore': {
                    const id = message.payload?.id;
                    const historyId = message.payload?.historyId;
                    if (!id || !historyId) {
                        return;
                    }
                    const restored = await (0, promptStore_1.restorePromptHistoryEntry)(this.context, id, historyId);
                    if (!restored) {
                        throw new Error('没有可恢复的历史版本');
                    }
                    const prompts = await (0, promptStore_1.listPrompts)(this.context);
                    webview.postMessage({ command: 'prompts.updated', payload: { prompts } });
                    webview.postMessage({ command: 'prompt.restored', payload: { id } });
                    break;
                }
                case 'prompt.insert': {
                    const id = message.payload?.id;
                    if (!id) {
                        return;
                    }
                    const prompts = await (0, promptStore_1.listPrompts)(this.context);
                    const target = prompts.find((item) => item.id === id);
                    if (!target) {
                        throw new Error('未找到提示词');
                    }
                    if (!target.content.trim()) {
                        throw new Error('该提示词内容为空，无法插入。');
                    }
                    const document = await vscode.workspace.openTextDocument({
                        content: target.content,
                        language: 'markdown'
                    });
                    await vscode.window.showTextDocument(document, { preview: true });
                    vscode.window.setStatusBarMessage('已打开提示词预览', 1500);
                    break;
                }
                case 'prompt.copy': {
                    const text = message.payload?.text;
                    const label = message.payload?.label || '内容';
                    if (!text?.trim()) {
                        return;
                    }
                    await vscode.env.clipboard.writeText(text);
                    vscode.window.setStatusBarMessage(`${label}已复制`, 1500);
                    break;
                }
                case 'special.create': {
                    const name = message.payload?.name || '新建信息';
                    const created = await (0, specialInfoStore_1.createSpecialInfo)(this.context, name);
                    const items = await (0, specialInfoStore_1.listSpecialInfos)(this.context);
                    webview.postMessage({ command: 'special.updated', payload: { items } });
                    webview.postMessage({ command: 'special.created', payload: { id: created.id } });
                    break;
                }
                case 'special.seed': {
                    const created = await (0, specialInfoStore_1.createSpecialInfo)(this.context, '项目概要（示例）');
                    await (0, specialInfoStore_1.updateSpecialInfo)(this.context, created.id, {
                        details: '用于记录项目背景、目标与关键限制条件，便于后续快速回顾。',
                        info1: '资料来源：需求文档/会议纪要',
                        info2: '约束：交付周期两周',
                        info3: '请将详细信息优化为 3-5 条要点'
                    });
                    const items = await (0, specialInfoStore_1.listSpecialInfos)(this.context);
                    webview.postMessage({ command: 'special.updated', payload: { items } });
                    break;
                }
                case 'special.update': {
                    const id = message.payload?.id;
                    if (!id) {
                        return;
                    }
                    await (0, specialInfoStore_1.updateSpecialInfo)(this.context, id, {
                        name: message.payload?.name,
                        details: message.payload?.details,
                        info1: message.payload?.info1,
                        info2: message.payload?.info2,
                        info3: message.payload?.info3
                    });
                    const items = await (0, specialInfoStore_1.listSpecialInfos)(this.context);
                    webview.postMessage({ command: 'special.updated', payload: { items } });
                    break;
                }
                case 'special.delete': {
                    const id = message.payload?.id;
                    if (!id) {
                        return;
                    }
                    await (0, specialInfoStore_1.deleteSpecialInfo)(this.context, id);
                    const items = await (0, specialInfoStore_1.listSpecialInfos)(this.context);
                    webview.postMessage({ command: 'special.updated', payload: { items } });
                    break;
                }
                case 'special.details.delete': {
                    const id = message.payload?.id;
                    const historyId = message.payload?.historyId;
                    if (!id || !historyId) {
                        return;
                    }
                    await (0, specialInfoStore_1.deleteSpecialInfoDetailsHistory)(this.context, id, historyId);
                    const items = await (0, specialInfoStore_1.listSpecialInfos)(this.context);
                    webview.postMessage({ command: 'special.updated', payload: { items } });
                    break;
                }
                case 'special.copy': {
                    const text = message.payload?.text;
                    const label = message.payload?.label || '内容';
                    if (!text?.trim()) {
                        return;
                    }
                    await vscode.env.clipboard.writeText(text);
                    vscode.window.setStatusBarMessage(`${label}已复制`, 1500);
                    break;
                }
                case 'special.optimize': {
                    const id = message.payload?.id;
                    const details = message.payload?.details;
                    const info1 = message.payload?.info1;
                    const info2 = message.payload?.info2;
                    const info3 = message.payload?.info3;
                    if (!id) {
                        return;
                    }
                    if (!details?.trim()) {
                        throw new Error('请先填写详细信息');
                    }
                    if (!info3?.trim()) {
                        throw new Error('请先填写信息3（优化要求）');
                    }
                    const settings = (0, settings_1.getSettings)();
                    const prompt = `请根据信息1：${info1 ?? ''} + 信息2：${info2 ?? ''} 的内容 + 详细信息：${details} 中的内容 + ${info3}`;
                    const optimized = await (0, spark_1.callSparkAssistant)(settings, prompt);
                    await (0, specialInfoStore_1.updateSpecialInfo)(this.context, id, {
                        details: optimized,
                        info1: info1 ?? '',
                        info2: info2 ?? '',
                        info3: info3 ?? ''
                    });
                    const items = await (0, specialInfoStore_1.listSpecialInfos)(this.context);
                    webview.postMessage({ command: 'special.updated', payload: { items } });
                    webview.postMessage({ command: 'special.optimized', payload: { id } });
                    break;
                }
                case 'special.restoreDetails': {
                    const id = message.payload?.id;
                    const historyId = message.payload?.historyId;
                    if (!id || !historyId) {
                        return;
                    }
                    const restored = await (0, specialInfoStore_1.restoreSpecialInfoDetails)(this.context, id, historyId);
                    if (!restored) {
                        throw new Error('没有可恢复的详细信息版本');
                    }
                    const items = await (0, specialInfoStore_1.listSpecialInfos)(this.context);
                    webview.postMessage({ command: 'special.updated', payload: { items } });
                    webview.postMessage({ command: 'special.detailsRestored', payload: { id } });
                    break;
                }
                case 'mcp.create': {
                    const name = message.payload?.name || '新建MCP';
                    const created = await (0, mcpStore_1.createMcpItem)(this.context, name);
                    const items = await (0, mcpStore_1.listMcpItems)(this.context);
                    webview.postMessage({ command: 'mcp.updated', payload: { items } });
                    webview.postMessage({ command: 'mcp.created', payload: { id: created.id } });
                    break;
                }
                case 'mcp.seed': {
                    const code = `{
  "mcpServers": {
    "filesystem": {
      "command": "node",
      "args": [
        "-e",
        "require('@modelcontextprotocol/server-filesystem').createServer({\\"paths\\": {\\"workspace\\": \\"C:\\\\Workspace\\"}}).then(server => server.start())"
      ]
    }
  }
}`;
                    const created = await (0, mcpStore_1.createMcpItem)(this.context, '文件系统 MCP（示例）');
                    await (0, mcpStore_1.updateMcpItem)(this.context, created.id, {
                        description: '示例：通过 MCP 协议暴露本地目录读取能力，便于工具访问指定路径。',
                        code,
                        compilerType: 'codex',
                        example: code
                    });
                    const items = await (0, mcpStore_1.listMcpItems)(this.context);
                    webview.postMessage({ command: 'mcp.updated', payload: { items } });
                    break;
                }
                case 'apikey.seed': {
                    const created = await (0, apiKeyStore_1.createApiKey)(this.context, '讯飞星火（示例）');
                    await (0, apiKeyStore_1.updateApiKey)(this.context, created.id, {
                        website: 'https://www.xfyun.cn/',
                        apiKey: '请填写你的密钥',
                        category: '大模型'
                    });
                    const items = await (0, apiKeyStore_1.listApiKeys)(this.context);
                    webview.postMessage({ command: 'apikey.updated', payload: { items } });
                    break;
                }
                case 'mcp.update': {
                    const id = message.payload?.id;
                    if (!id) {
                        return;
                    }
                    await (0, mcpStore_1.updateMcpItem)(this.context, id, {
                        name: message.payload?.name,
                        description: message.payload?.description,
                        code: message.payload?.code,
                        compilerType: message.payload?.compilerType,
                        example: message.payload?.example
                    });
                    const items = await (0, mcpStore_1.listMcpItems)(this.context);
                    webview.postMessage({ command: 'mcp.updated', payload: { items } });
                    break;
                }
                case 'mcp.delete': {
                    const id = message.payload?.id;
                    if (!id) {
                        return;
                    }
                    const confirm = await vscode.window.showWarningMessage('确定删除该 MCP 记录？此操作不可撤销。', { modal: true }, '删除');
                    if (confirm !== '删除') {
                        return;
                    }
                    await (0, mcpStore_1.deleteMcpItem)(this.context, id);
                    const items = await (0, mcpStore_1.listMcpItems)(this.context);
                    webview.postMessage({ command: 'mcp.updated', payload: { items } });
                    break;
                }
                case 'mcp.optimizeDescription': {
                    const id = message.payload?.id;
                    const name = message.payload?.name;
                    const code = message.payload?.code;
                    const compilerType = message.payload?.compilerType;
                    if (!id) {
                        return;
                    }
                    if (!code?.trim()) {
                        throw new Error('请先填写 MCP 代码');
                    }
                    const settings = (0, settings_1.getSettings)();
                    const prompt = [
                        '请根据 MCP 代码生成 2-4 句中文功能描述。',
                        '输出要求：只返回描述正文，不要标题、前缀、列表、引号或代码块。',
                        '描述必须包含：服务类型、操作对象、路径管理方式、协议兼容性。',
                        '描述需包含术语：文件系统代理、路径映射、MCP协议。',
                        '',
                        `名称（可忽略）：${name ?? ''}`,
                        `编译器类型（仅供理解）：${compilerType ?? ''}`,
                        'MCP代码：',
                        code
                    ].join('\n');
                    const descriptionRaw = await (0, spark_1.callSparkAssistant)(settings, prompt);
                    const description = normalizeMcpDescription(descriptionRaw);
                    await (0, mcpStore_1.updateMcpItem)(this.context, id, {
                        name: name ?? '',
                        code: code ?? '',
                        compilerType: compilerType ?? '',
                        description
                    });
                    const items = await (0, mcpStore_1.listMcpItems)(this.context);
                    webview.postMessage({ command: 'mcp.updated', payload: { items } });
                    webview.postMessage({ command: 'mcp.descriptionOptimized', payload: { id } });
                    break;
                }
                case 'mcp.optimizeExample': {
                    const id = message.payload?.id;
                    const name = message.payload?.name;
                    const description = message.payload?.description;
                    const code = message.payload?.code;
                    const compilerType = message.payload?.compilerType;
                    if (!id) {
                        return;
                    }
                    if (!code?.trim()) {
                        throw new Error('请先填写 MCP 代码');
                    }
                    if (!compilerType?.trim()) {
                        throw new Error('请先填写编译器类型');
                    }
                    const settings = (0, settings_1.getSettings)();
                    const prompt = [
                        '请生成可直接使用的 MCP 示例配置。',
                        '输出要求：仅输出一个 JSON 对象，不要解释、不要前缀、不要代码块。',
                        '必须符合编译器类型对应的 MCP 规范格式，且字段真实可用。',
                        '示例需体现 MCP 代码的关键结构与字段，避免伪代码或占位符。',
                        '',
                        `名称：${name ?? ''}`,
                        `功能描述：${description ?? ''}`,
                        `编译器类型：${compilerType}`,
                        'MCP代码：',
                        code
                    ].join('\n');
                    const exampleRaw = await (0, spark_1.callSparkAssistant)(settings, prompt);
                    const example = normalizeMcpExample(exampleRaw);
                    await (0, mcpStore_1.updateMcpItem)(this.context, id, {
                        name: name ?? '',
                        description: description ?? '',
                        code: code ?? '',
                        compilerType: compilerType ?? '',
                        example
                    });
                    const items = await (0, mcpStore_1.listMcpItems)(this.context);
                    webview.postMessage({ command: 'mcp.updated', payload: { items } });
                    webview.postMessage({ command: 'mcp.exampleOptimized', payload: { id } });
                    break;
                }
                case 'mcp.copy': {
                    const text = message.payload?.text;
                    const label = message.payload?.label || '内容';
                    if (!text) {
                        return;
                    }
                    await vscode.env.clipboard.writeText(text);
                    vscode.window.setStatusBarMessage(`${label}已复制`, 1500);
                    break;
                }
                case 'mcp.insert': {
                    const text = message.payload?.text;
                    const label = message.payload?.label || '内容';
                    if (!text) {
                        return;
                    }
                    const editor = vscode.window.activeTextEditor;
                    if (editor) {
                        await editor.edit((editBuilder) => {
                            editBuilder.replace(editor.selection, text);
                        });
                    }
                    else {
                        const document = await vscode.workspace.openTextDocument({
                            content: text,
                            language: 'plaintext'
                        });
                        await vscode.window.showTextDocument(document, { preview: false });
                    }
                    vscode.window.setStatusBarMessage(`${label}已插入`, 1500);
                    break;
                }
                case 'quick.copy': {
                    const text = message.payload?.text;
                    const label = message.payload?.label || '内容';
                    if (!text?.trim()) {
                        return;
                    }
                    await vscode.env.clipboard.writeText(text);
                    vscode.window.setStatusBarMessage(`${label}已复制`, 1500);
                    break;
                }
                case 'quick.insert': {
                    const text = message.payload?.text;
                    const label = message.payload?.label || '内容';
                    if (!text?.trim()) {
                        return;
                    }
                    const editor = vscode.window.activeTextEditor;
                    if (editor) {
                        await editor.edit((editBuilder) => {
                            editBuilder.replace(editor.selection, text);
                        });
                    }
                    else {
                        const document = await vscode.workspace.openTextDocument({
                            content: text,
                            language: 'plaintext'
                        });
                        await vscode.window.showTextDocument(document, { preview: false });
                    }
                    vscode.window.setStatusBarMessage(`${label}已插入`, 1500);
                    break;
                }
                case 'quick.path': {
                    const mode = message.payload?.mode || 'relative';
                    const action = message.payload?.action || 'copy';
                    const editor = vscode.window.activeTextEditor;
                    if (!editor) {
                        vscode.window.showInformationMessage('没有可用的编辑器');
                        return;
                    }
                    const fileUri = editor.document.uri;
                    if (fileUri.scheme !== 'file') {
                        vscode.window.showInformationMessage('当前文件没有磁盘路径');
                        return;
                    }
                    let output = fileUri.fsPath;
                    let label = '绝对路径';
                    if (mode === 'relative') {
                        const workspaceFolder = vscode.workspace.getWorkspaceFolder(fileUri);
                        if (workspaceFolder) {
                            output = path.relative(workspaceFolder.uri.fsPath, fileUri.fsPath);
                            label = '相对路径';
                        }
                    }
                    if (action === 'copy') {
                        await vscode.env.clipboard.writeText(output);
                        vscode.window.setStatusBarMessage(`${label}已复制`, 1500);
                    }
                    else {
                        await editor.edit((editBuilder) => {
                            editBuilder.replace(editor.selection, output);
                        });
                        vscode.window.setStatusBarMessage(`${label}已插入`, 1500);
                    }
                    break;
                }
                case 'plan.add': {
                    const listType = message.payload?.listType;
                    const text = message.payload?.text;
                    const details = message.payload?.details ?? '';
                    const priorityValue = message.payload?.priority;
                    const priority = Number.isFinite(priorityValue) ? priorityValue : undefined;
                    if (!listType || !text) {
                        return;
                    }
                    await (0, planStore_1.addPlanItem)(this.context, listType, text, details, priority);
                    const plansData = await (0, planStore_1.getPlans)(this.context);
                    const plans = { daily: plansData.daily, weekly: plansData.weekly };
                    webview.postMessage({ command: 'plans.updated', payload: { plans } });
                    break;
                }
                case 'plan.seed': {
                    const listType = message.payload?.listType ?? 'daily';
                    if (listType === 'daily') {
                        await (0, planStore_1.addPlanItem)(this.context, 'daily', '整理今日优先级', '列出 3 件最重要的事情并确认完成标准', 2);
                        await (0, planStore_1.addPlanItem)(this.context, 'daily', '完成翻译功能自测', '覆盖中英互译、选区翻译与替换', 1);
                    }
                    else {
                        await (0, planStore_1.addPlanItem)(this.context, 'weekly', '整理周报要点', '输出里程碑/风险/下周计划', 2);
                        await (0, planStore_1.addPlanItem)(this.context, 'weekly', '回顾计划看板', '调整优先级并清理已完成事项', 3);
                    }
                    const plansData = await (0, planStore_1.getPlans)(this.context);
                    const plans = { daily: plansData.daily, weekly: plansData.weekly };
                    webview.postMessage({ command: 'plans.updated', payload: { plans } });
                    break;
                }
                case 'plan.toggle': {
                    const listType = message.payload?.listType;
                    const id = message.payload?.id;
                    const done = message.payload?.done;
                    if (!listType || !id) {
                        return;
                    }
                    await (0, planStore_1.togglePlanItem)(this.context, listType, id, Boolean(done));
                    const plansData = await (0, planStore_1.getPlans)(this.context);
                    const plans = { daily: plansData.daily, weekly: plansData.weekly };
                    webview.postMessage({ command: 'plans.updated', payload: { plans } });
                    break;
                }
                case 'plan.delete': {
                    const listType = message.payload?.listType;
                    const id = message.payload?.id;
                    if (!listType || !id) {
                        return;
                    }
                    await (0, planStore_1.deletePlanItem)(this.context, listType, id);
                    const plansData = await (0, planStore_1.getPlans)(this.context);
                    const plans = { daily: plansData.daily, weekly: plansData.weekly };
                    webview.postMessage({ command: 'plans.updated', payload: { plans } });
                    break;
                }
                case 'translate.run': {
                    const text = message.payload?.text;
                    const settings = (0, settings_1.getSettings)();
                    const from = message.payload?.from ||
                        settings.niutransDefaultFrom ||
                        'zh';
                    const to = message.payload?.to ||
                        settings.niutransDefaultTo ||
                        'en';
                    if (!text) {
                        return;
                    }
                    const result = await (0, niutrans_1.translateText)(settings, from, to, text);
                    webview.postMessage({
                        command: 'translate.result',
                        payload: { text: result.tgtText }
                    });
                    break;
                }
                case 'translate.autoCopy': {
                    const payloadText = message.payload?.text;
                    const settings = (0, settings_1.getSettings)();
                    let text = payloadText ?? '';
                    if (!text.trim()) {
                        const editor = vscode.window.activeTextEditor;
                        if (editor) {
                            text = editor.document.getText(editor.selection);
                        }
                    }
                    if (!text.trim()) {
                        const hint = '请先选中文本或输入要翻译的内容';
                        webview.postMessage({
                            command: 'error',
                            payload: { message: hint, command: message.command }
                        });
                        vscode.window.setStatusBarMessage(hint, 2000);
                        return;
                    }
                    const hasChinese = /[\u4e00-\u9fa5]/.test(text);
                    const from = hasChinese ? 'zh' : 'en';
                    const to = hasChinese ? 'en' : 'zh';
                    const result = await (0, niutrans_1.translateText)(settings, from, to, text);
                    await vscode.env.clipboard.writeText(result.tgtText);
                    webview.postMessage({
                        command: 'translate.result',
                        payload: { text: result.tgtText }
                    });
                    vscode.window.setStatusBarMessage('已翻译并复制到剪贴板', 1500);
                    break;
                }
                case 'translate.selection': {
                    const payloadText = message.payload?.text;
                    const settings = (0, settings_1.getSettings)();
                    let text = payloadText ?? '';
                    if (!text.trim()) {
                        const editor = vscode.window.activeTextEditor;
                        if (editor) {
                            text = editor.document.getText(editor.selection);
                        }
                    }
                    if (!text.trim()) {
                        const hint = '请先选中文本或输入要翻译的内容';
                        webview.postMessage({
                            command: 'error',
                            payload: { message: hint, command: message.command }
                        });
                        vscode.window.setStatusBarMessage(hint, 2000);
                        return;
                    }
                    webview.postMessage({
                        command: 'translate.source',
                        payload: { text }
                    });
                    const hasChinese = /[\u4e00-\u9fa5]/.test(text);
                    const from = hasChinese ? 'zh' : 'en';
                    const to = hasChinese ? 'en' : 'zh';
                    const result = await (0, niutrans_1.translateText)(settings, from, to, text);
                    webview.postMessage({
                        command: 'translate.result',
                        payload: { text: result.tgtText }
                    });
                    vscode.window.setStatusBarMessage('已翻译', 1500);
                    break;
                }
                case 'translate.copy': {
                    const text = message.payload?.text;
                    if (text) {
                        await vscode.env.clipboard.writeText(text);
                        vscode.window.setStatusBarMessage('已复制到剪贴板', 1500);
                    }
                    break;
                }
                case 'translate.replace': {
                    const text = message.payload?.text;
                    if (!text) {
                        return;
                    }
                    const editor = vscode.window.activeTextEditor;
                    if (!editor) {
                        throw new Error('没有可用的编辑器来替换内容');
                    }
                    await editor.edit((editBuilder) => {
                        editBuilder.replace(editor.selection, text);
                    });
                    break;
                }
                case 'translate.newDoc': {
                    const text = message.payload?.text;
                    if (!text) {
                        return;
                    }
                    const document = await vscode.workspace.openTextDocument({
                        content: text,
                        language: 'markdown'
                    });
                    await vscode.window.showTextDocument(document, { preview: false });
                    break;
                }
                case 'action': {
                    const actionId = message.payload?.id;
                    if (!actionId) {
                        return;
                    }
                    if (actionId === 'prompt.insert') {
                        const prompts = await (0, promptStore_1.listPrompts)(this.context);
                        if (prompts.length === 0) {
                            vscode.window.showInformationMessage('还没有提示词，请先新建。');
                            return;
                        }
                        const preferredId = message.payload?.promptId;
                        let selectedPrompt = preferredId
                            ? prompts.find((item) => item.id === preferredId)
                            : undefined;
                        if (!selectedPrompt) {
                            const items = prompts.map((item) => ({
                                label: item.title || '未命名提示词',
                                description: item.content
                                    ? item.content.replace(/\s+/g, ' ').slice(0, 40)
                                    : '内容为空',
                                detail: item.content ? item.content.slice(0, 120) : undefined,
                                prompt: item
                            }));
                            const picked = await vscode.window.showQuickPick(items, {
                                placeHolder: '选择要插入的提示词'
                            });
                            if (!picked) {
                                return;
                            }
                            selectedPrompt = picked.prompt;
                        }
                        if (!selectedPrompt.content.trim()) {
                            vscode.window.showInformationMessage('该提示词内容为空，无法插入。');
                            return;
                        }
                        const document = await vscode.workspace.openTextDocument({
                            content: selectedPrompt.content,
                            language: 'markdown'
                        });
                        await vscode.window.showTextDocument(document, { preview: true });
                        vscode.window.setStatusBarMessage('已打开提示词预览', 1500);
                        return;
                    }
                    if (actionId === 'plan.quickAdd') {
                        const listPick = await vscode.window.showQuickPick([
                            { label: '每日计划', value: 'daily' },
                            { label: '每周计划', value: 'weekly' }
                        ], { placeHolder: '选择计划类型' });
                        if (!listPick) {
                            return;
                        }
                        const text = await vscode.window.showInputBox({
                            prompt: '输入计划标题',
                            placeHolder: listPick.value === 'daily' ? '例如：完成日报' : '例如：周报整理',
                            ignoreFocusOut: true
                        });
                        if (!text || !text.trim()) {
                            return;
                        }
                        const details = (await vscode.window.showInputBox({
                            prompt: '输入任务详情（可选）',
                            placeHolder: '补充说明或执行步骤',
                            ignoreFocusOut: true
                        })) ?? '';
                        const priorityPick = await vscode.window.showQuickPick([
                            { label: '优先级 1（最高）', value: 1 },
                            { label: '优先级 2', value: 2 },
                            { label: '优先级 3（默认）', value: 3 },
                            { label: '优先级 4', value: 4 },
                            { label: '优先级 5（最低）', value: 5 }
                        ], { placeHolder: '选择优先级（1 最高）', ignoreFocusOut: true });
                        await (0, planStore_1.addPlanItem)(this.context, listPick.value, text.trim(), details.trim(), priorityPick?.value);
                        const plansData = await (0, planStore_1.getPlans)(this.context);
                        const plans = { daily: plansData.daily, weekly: plansData.weekly };
                        webview.postMessage({ command: 'plans.updated', payload: { plans } });
                        vscode.window.setStatusBarMessage('已新增计划', 1500);
                        return;
                    }
                    if (actionId === 'translate.autoCopy') {
                        const editor = vscode.window.activeTextEditor;
                        let text = '';
                        if (editor) {
                            text = editor.document.getText(editor.selection);
                        }
                        if (!text.trim()) {
                            text =
                                (await vscode.window.showInputBox({
                                    prompt: '请输入需要翻译的文本',
                                    ignoreFocusOut: true
                                })) ?? '';
                        }
                        if (!text.trim()) {
                            return;
                        }
                        const settings = (0, settings_1.getSettings)();
                        const hasChinese = /[\u4e00-\u9fa5]/.test(text);
                        const from = hasChinese ? 'zh' : 'en';
                        const to = hasChinese ? 'en' : 'zh';
                        const result = await (0, niutrans_1.translateText)(settings, from, to, text);
                        await vscode.env.clipboard.writeText(result.tgtText);
                        webview.postMessage({
                            command: 'translate.result',
                            payload: { text: result.tgtText }
                        });
                        vscode.window.setStatusBarMessage('已翻译并复制到剪贴板', 1500);
                        return;
                    }
                    vscode.window.setStatusBarMessage(`Workflow Box: ${actionId}`, 1500);
                    break;
                }
                default:
                    break;
            }
        }
        catch (error) {
            const messageText = error instanceof Error ? error.message : '发生未知错误';
            webview.postMessage({
                command: 'error',
                payload: { message: messageText, command: message.command }
            });
            vscode.window.showErrorMessage(messageText);
        }
    }
    getWebviewHtml(webview) {
        const htmlPath = vscode.Uri.joinPath(this.extensionUri, ...WEBVIEW_ROOT, 'index.html');
        let html = '';
        try {
            html = fs.readFileSync(htmlPath.fsPath, 'utf8');
        }
        catch (error) {
            return this.getFallbackHtml(webview);
        }
        const csp = [
            "default-src 'none'",
            `img-src ${webview.cspSource} https: data:`,
            `script-src ${webview.cspSource}`,
            `style-src ${webview.cspSource} 'unsafe-inline'`,
            `font-src ${webview.cspSource}`
        ].join('; ');
        html = html.replace('</head>', `<meta http-equiv="Content-Security-Policy" content="${csp}"></head>`);
        return this.rewriteResourceUris(webview, html);
    }
    rewriteResourceUris(webview, html) {
        return html.replace(/(src|href)="(.*?)"/g, (match, attr, value) => {
            if (value.startsWith('http') ||
                value.startsWith('data:') ||
                value.startsWith('#')) {
                return match;
            }
            const normalized = value.replace(/^\.\//, '').replace(/^\//, '');
            const resourceUri = webview.asWebviewUri(vscode.Uri.joinPath(this.extensionUri, ...WEBVIEW_ROOT, normalized));
            return `${attr}="${resourceUri}"`;
        });
    }
    getFallbackHtml(webview) {
        const csp = [
            "default-src 'none'",
            `img-src ${webview.cspSource} https: data:`,
            `script-src ${webview.cspSource}`,
            `style-src ${webview.cspSource} 'unsafe-inline'`,
            `font-src ${webview.cspSource}`
        ].join('; ');
        return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8">
    <meta http-equiv="Content-Security-Policy" content="${csp}">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Workflow Box</title>
    <style>
      body {
        font-family: var(--vscode-font-family);
        padding: 16px;
      }
    </style>
  </head>
  <body>
    <h2>Workflow Box</h2>
    <p>The webview bundle is not built yet.</p>
    <p>Run <code>npm run build:webview</code> and reload the window.</p>
  </body>
</html>`;
    }
}
exports.SidebarProvider = SidebarProvider;
SidebarProvider.viewType = 'workflowBox.sidebarView';
//# sourceMappingURL=sidebarProvider.js.map