import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';
import {
  createPrompt,
  deletePrompt,
  deletePromptHistoryEntry,
  listPrompts,
  restorePromptHistoryEntry,
  updatePrompt
} from './storage/promptStore';
import { addPlanItem, deletePlanItem, getPlans, togglePlanItem } from './storage/planStore';
import {
  createSpecialInfo,
  deleteSpecialInfo,
  deleteSpecialInfoDetailsHistory,
  listSpecialInfos,
  restoreSpecialInfoDetails,
  updateSpecialInfo
} from './storage/specialInfoStore';
import {
  createMcpItem,
  deleteMcpItem,
  listMcpItems,
  updateMcpItem
} from './storage/mcpStore';
import {
  createApiKey,
  deleteApiKey,
  listApiKeys,
  updateApiKey
} from './storage/apiKeyStore';
import { callSparkAssistant } from './services/spark';
import { translateText } from './services/niutrans';
import { getSettings, getSettingsSummary, updateSettings } from './services/settings';

const WEBVIEW_ROOT = ['dist', 'webview'];

const stripCodeFences = (value: string): string =>
  value.replace(/```[a-zA-Z0-9_-]*\s*([\s\S]*?)```/g, '$1').trim();

const normalizeMcpDescription = (raw: string): string => {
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

const normalizeMcpExample = (raw: string): string => {
  const text = stripCodeFences(raw);
  const first = text.indexOf('{');
  const last = text.lastIndexOf('}');
  if (first < 0 || last <= first) {
    throw new Error('模型未返回有效 JSON 示例');
  }
  const candidate = text.slice(first, last + 1);
  try {
    const parsed = JSON.parse(candidate) as unknown;
    return JSON.stringify(parsed, null, 2);
  } catch (error) {
    throw new Error('模型返回的示例不是有效 JSON');
  }
};

export class SidebarProvider implements vscode.WebviewViewProvider {
  public static readonly viewType = 'workflowBox.sidebarView';

  private readonly extensionUri: vscode.Uri;
  private view?: vscode.WebviewView;

  constructor(private readonly context: vscode.ExtensionContext) {
    this.extensionUri = context.extensionUri;
  }

  public resolveWebviewView(webviewView: vscode.WebviewView): void {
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

  public async show(): Promise<void> {
    if (this.view) {
      this.view.show?.(true);
      return;
    }

    await vscode.commands.executeCommand('workbench.view.extension.workflowBox');
  }

  private async handleMessage(
    webview: vscode.Webview,
    message: { command?: string; payload?: Record<string, unknown> }
  ): Promise<void> {
    if (!message || typeof message !== 'object') {
      return;
    }

    try {
      switch (message.command) {
        case 'webviewReady': {
          const settings = getSettings();
          const prompts = await listPrompts(this.context);
          const plansData = await getPlans(this.context);
          const plans = { daily: plansData.daily, weekly: plansData.weekly };
          const specialInfos = await listSpecialInfos(this.context);
          const mcpItems = await listMcpItems(this.context);
          const apiKeys = await listApiKeys(this.context);
          webview.postMessage({
            command: 'boot',
            payload: {
              prompts,
              plans,
              specialInfos,
              mcpItems,
              apiKeys,
              settings,
              settingsSummary: getSettingsSummary(settings)
            }
          });
          break;
        }
        case 'apikey.create': {
          const name = (message.payload?.name as string) || '新建密钥';
          const created = await createApiKey(this.context, name);
          const items = await listApiKeys(this.context);
          webview.postMessage({ command: 'apikey.updated', payload: { items } });
          webview.postMessage({ command: 'apikey.created', payload: { id: created.id } });
          break;
        }
        case 'apikey.update': {
          const id = message.payload?.id as string;
          if (!id) {
            return;
          }
          await updateApiKey(this.context, id, {
            name: message.payload?.name as string | undefined,
            website: message.payload?.website as string | undefined,
            apiKey: message.payload?.apiKey as string | undefined,
            category: message.payload?.category as string | undefined
          });
          const items = await listApiKeys(this.context);
          webview.postMessage({ command: 'apikey.updated', payload: { items } });
          break;
        }
        case 'apikey.delete': {
          const id = message.payload?.id as string;
          if (!id) {
            return;
          }
          await deleteApiKey(this.context, id);
          const items = await listApiKeys(this.context);
          webview.postMessage({ command: 'apikey.updated', payload: { items } });
          break;
        }
        case 'settings.update': {
          const updates = (message.payload ?? {}) as Record<string, string | number>;
          const settings = await updateSettings({
            niutransAppId: (updates.niutransAppId as string) ?? undefined,
            niutransApiKey: (updates.niutransApiKey as string) ?? undefined,
            niutransDefaultFrom: (updates.niutransDefaultFrom as string) ?? undefined,
            niutransDefaultTo: (updates.niutransDefaultTo as string) ?? undefined,
            sparkMode: (updates.sparkMode as 'websocket' | 'http') ?? undefined,
            sparkAppId: (updates.sparkAppId as string) ?? undefined,
            sparkApiKey: (updates.sparkApiKey as string) ?? undefined,
            sparkApiSecret: (updates.sparkApiSecret as string) ?? undefined,
            sparkAssistantId: (updates.sparkAssistantId as string) ?? undefined,
            sparkDomain: (updates.sparkDomain as string) ?? undefined,
            sparkTemperature: (updates.sparkTemperature as number) ?? undefined,
            sparkTopK: (updates.sparkTopK as number) ?? undefined,
            sparkMaxTokens: (updates.sparkMaxTokens as number) ?? undefined
          });
          webview.postMessage({
            command: 'settings.updated',
            payload: {
              settings,
              settingsSummary: getSettingsSummary(settings)
            }
          });
          break;
        }
        case 'prompt.create': {
          const title = (message.payload?.title as string) || '新建提示词';
          const created = await createPrompt(this.context, title);
          const prompts = await listPrompts(this.context);
          webview.postMessage({ command: 'prompts.updated', payload: { prompts } });
          webview.postMessage({ command: 'prompt.created', payload: { id: created.id } });
          break;
        }
        case 'prompt.seed': {
          const seeds = [
            {
              title: '需求澄清模板',
              category: '需求',
              content:
                '你是需求澄清助手。请根据我提供的需求描述，输出：\n1. 背景\n2. 目标\n3. 约束\n4. 里程碑\n5. 风险与依赖\n\n要求：内容简洁、可执行。'
            },
            {
              title: '代码评审清单',
              category: '代码审查',
              content:
                '请从以下维度审查代码并给出问题与建议：\n- 功能正确性\n- 边界条件\n- 性能与复杂度\n- 可维护性\n- 安全性\n\n输出格式：问题点 + 建议。'
            }
          ];
          for (const seed of seeds) {
            const created = await createPrompt(this.context, seed.title);
            await updatePrompt(this.context, created.id, {
              category: seed.category,
              content: seed.content
            });
          }
          const prompts = await listPrompts(this.context);
          webview.postMessage({ command: 'prompts.updated', payload: { prompts } });
          break;
        }
        case 'prompt.update': {
          const id = message.payload?.id as string;
          if (!id) {
            return;
          }
          const title = message.payload?.title as string | undefined;
          const category = message.payload?.category as string | undefined;
          const content = message.payload?.content as string | undefined;
          await updatePrompt(this.context, id, { title, category, content });
          const prompts = await listPrompts(this.context);
          webview.postMessage({ command: 'prompts.updated', payload: { prompts } });
          break;
        }
        case 'prompt.delete': {
          const id = message.payload?.id as string;
          if (!id) {
            return;
          }
          await deletePrompt(this.context, id);
          const prompts = await listPrompts(this.context);
          webview.postMessage({ command: 'prompts.updated', payload: { prompts } });
          break;
        }
        case 'prompt.history.delete': {
          const id = message.payload?.id as string;
          const historyId = message.payload?.historyId as string;
          if (!id || !historyId) {
            return;
          }
          await deletePromptHistoryEntry(this.context, id, historyId);
          const prompts = await listPrompts(this.context);
          webview.postMessage({ command: 'prompts.updated', payload: { prompts } });
          break;
        }
        case 'prompt.optimize': {
          const id = message.payload?.id as string;
          const content = message.payload?.content as string;
          if (!id || !content) {
            return;
          }
          const settings = getSettings();
          const instruction =
            '你是一名专业提示词优化助手。请在不改变意图的前提下，优化以下提示词的结构、约束与清晰度，并输出优化后的完整提示词：';
          const optimized = await callSparkAssistant(settings, `${instruction}\n\n${content}`);
          await updatePrompt(this.context, id, { content: optimized });
          const prompts = await listPrompts(this.context);
          webview.postMessage({ command: 'prompts.updated', payload: { prompts } });
          webview.postMessage({ command: 'prompt.optimized', payload: { id } });
          break;
        }
        case 'prompt.restore': {
          const id = message.payload?.id as string;
          const historyId = message.payload?.historyId as string;
          if (!id || !historyId) {
            return;
          }
          const restored = await restorePromptHistoryEntry(this.context, id, historyId);
          if (!restored) {
            throw new Error('没有可恢复的历史版本');
          }
          const prompts = await listPrompts(this.context);
          webview.postMessage({ command: 'prompts.updated', payload: { prompts } });
          webview.postMessage({ command: 'prompt.restored', payload: { id } });
          break;
        }
        case 'prompt.insert': {
          const id = message.payload?.id as string;
          if (!id) {
            return;
          }
          const prompts = await listPrompts(this.context);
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
          const text = message.payload?.text as string;
          const label = (message.payload?.label as string) || '内容';
          if (!text?.trim()) {
            return;
          }
          await vscode.env.clipboard.writeText(text);
          vscode.window.setStatusBarMessage(`${label}已复制`, 1500);
          break;
        }
        case 'special.create': {
          const name = (message.payload?.name as string) || '新建信息';
          const created = await createSpecialInfo(this.context, name);
          const items = await listSpecialInfos(this.context);
          webview.postMessage({ command: 'special.updated', payload: { items } });
          webview.postMessage({ command: 'special.created', payload: { id: created.id } });
          break;
        }
        case 'special.seed': {
          const created = await createSpecialInfo(this.context, '项目概要（示例）');
          await updateSpecialInfo(this.context, created.id, {
            details: '用于记录项目背景、目标与关键限制条件，便于后续快速回顾。',
            info1: '资料来源：需求文档/会议纪要',
            info2: '约束：交付周期两周',
            info3: '请将详细信息优化为 3-5 条要点'
          });
          const items = await listSpecialInfos(this.context);
          webview.postMessage({ command: 'special.updated', payload: { items } });
          break;
        }
        case 'special.update': {
          const id = message.payload?.id as string;
          if (!id) {
            return;
          }
          await updateSpecialInfo(this.context, id, {
            name: message.payload?.name as string | undefined,
            details: message.payload?.details as string | undefined,
            info1: message.payload?.info1 as string | undefined,
            info2: message.payload?.info2 as string | undefined,
            info3: message.payload?.info3 as string | undefined
          });
          const items = await listSpecialInfos(this.context);
          webview.postMessage({ command: 'special.updated', payload: { items } });
          break;
        }
        case 'special.delete': {
          const id = message.payload?.id as string;
          if (!id) {
            return;
          }
          await deleteSpecialInfo(this.context, id);
          const items = await listSpecialInfos(this.context);
          webview.postMessage({ command: 'special.updated', payload: { items } });
          break;
        }
        case 'special.details.delete': {
          const id = message.payload?.id as string;
          const historyId = message.payload?.historyId as string;
          if (!id || !historyId) {
            return;
          }
          await deleteSpecialInfoDetailsHistory(this.context, id, historyId);
          const items = await listSpecialInfos(this.context);
          webview.postMessage({ command: 'special.updated', payload: { items } });
          break;
        }
        case 'special.copy': {
          const text = message.payload?.text as string;
          const label = (message.payload?.label as string) || '内容';
          if (!text?.trim()) {
            return;
          }
          await vscode.env.clipboard.writeText(text);
          vscode.window.setStatusBarMessage(`${label}已复制`, 1500);
          break;
        }
        case 'special.optimize': {
          const id = message.payload?.id as string;
          const details = message.payload?.details as string;
          const info1 = message.payload?.info1 as string;
          const info2 = message.payload?.info2 as string;
          const info3 = message.payload?.info3 as string;
          if (!id) {
            return;
          }
          if (!details?.trim()) {
            throw new Error('请先填写详细信息');
          }
          if (!info3?.trim()) {
            throw new Error('请先填写信息3（优化要求）');
          }
          const settings = getSettings();
          const prompt = `请根据信息1：${info1 ?? ''} + 信息2：${info2 ?? ''} 的内容 + 详细信息：${details} 中的内容 + ${info3}`;
          const optimized = await callSparkAssistant(settings, prompt);
          await updateSpecialInfo(this.context, id, {
            details: optimized,
            info1: info1 ?? '',
            info2: info2 ?? '',
            info3: info3 ?? ''
          });
          const items = await listSpecialInfos(this.context);
          webview.postMessage({ command: 'special.updated', payload: { items } });
          webview.postMessage({ command: 'special.optimized', payload: { id } });
          break;
        }
        case 'special.restoreDetails': {
          const id = message.payload?.id as string;
          const historyId = message.payload?.historyId as string;
          if (!id || !historyId) {
            return;
          }
          const restored = await restoreSpecialInfoDetails(this.context, id, historyId);
          if (!restored) {
            throw new Error('没有可恢复的详细信息版本');
          }
          const items = await listSpecialInfos(this.context);
          webview.postMessage({ command: 'special.updated', payload: { items } });
          webview.postMessage({ command: 'special.detailsRestored', payload: { id } });
          break;
        }
        case 'mcp.create': {
          const name = (message.payload?.name as string) || '新建MCP';
          const created = await createMcpItem(this.context, name);
          const items = await listMcpItems(this.context);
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
          const created = await createMcpItem(this.context, '文件系统 MCP（示例）');
          await updateMcpItem(this.context, created.id, {
            description:
              '示例：通过 MCP 协议暴露本地目录读取能力，便于工具访问指定路径。',
            code,
            compilerType: 'codex',
            example: code
          });
          const items = await listMcpItems(this.context);
          webview.postMessage({ command: 'mcp.updated', payload: { items } });
          break;
        }
        case 'apikey.seed': {
          const created = await createApiKey(this.context, '讯飞星火（示例）');
          await updateApiKey(this.context, created.id, {
            website: 'https://www.xfyun.cn/',
            apiKey: '请填写你的密钥',
            category: '大模型'
          });
          const items = await listApiKeys(this.context);
          webview.postMessage({ command: 'apikey.updated', payload: { items } });
          break;
        }
        case 'mcp.update': {
          const id = message.payload?.id as string;
          if (!id) {
            return;
          }
          await updateMcpItem(this.context, id, {
            name: message.payload?.name as string | undefined,
            description: message.payload?.description as string | undefined,
            code: message.payload?.code as string | undefined,
            compilerType: message.payload?.compilerType as string | undefined,
            example: message.payload?.example as string | undefined
          });
          const items = await listMcpItems(this.context);
          webview.postMessage({ command: 'mcp.updated', payload: { items } });
          break;
        }
        case 'mcp.delete': {
          const id = message.payload?.id as string;
          if (!id) {
            return;
          }
          const confirm = await vscode.window.showWarningMessage(
            '确定删除该 MCP 记录？此操作不可撤销。',
            { modal: true },
            '删除'
          );
          if (confirm !== '删除') {
            return;
          }
          await deleteMcpItem(this.context, id);
          const items = await listMcpItems(this.context);
          webview.postMessage({ command: 'mcp.updated', payload: { items } });
          break;
        }
        case 'mcp.optimizeDescription': {
          const id = message.payload?.id as string;
          const name = message.payload?.name as string;
          const code = message.payload?.code as string;
          const compilerType = message.payload?.compilerType as string;
          if (!id) {
            return;
          }
          if (!code?.trim()) {
            throw new Error('请先填写 MCP 代码');
          }
          const settings = getSettings();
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
          const descriptionRaw = await callSparkAssistant(settings, prompt);
          const description = normalizeMcpDescription(descriptionRaw);
          await updateMcpItem(this.context, id, {
            name: name ?? '',
            code: code ?? '',
            compilerType: compilerType ?? '',
            description
          });
          const items = await listMcpItems(this.context);
          webview.postMessage({ command: 'mcp.updated', payload: { items } });
          webview.postMessage({ command: 'mcp.descriptionOptimized', payload: { id } });
          break;
        }
        case 'mcp.optimizeExample': {
          const id = message.payload?.id as string;
          const name = message.payload?.name as string;
          const description = message.payload?.description as string;
          const code = message.payload?.code as string;
          const compilerType = message.payload?.compilerType as string;
          if (!id) {
            return;
          }
          if (!code?.trim()) {
            throw new Error('请先填写 MCP 代码');
          }
          if (!compilerType?.trim()) {
            throw new Error('请先填写编译器类型');
          }
          const settings = getSettings();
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
          const exampleRaw = await callSparkAssistant(settings, prompt);
          const example = normalizeMcpExample(exampleRaw);
          await updateMcpItem(this.context, id, {
            name: name ?? '',
            description: description ?? '',
            code: code ?? '',
            compilerType: compilerType ?? '',
            example
          });
          const items = await listMcpItems(this.context);
          webview.postMessage({ command: 'mcp.updated', payload: { items } });
          webview.postMessage({ command: 'mcp.exampleOptimized', payload: { id } });
          break;
        }
        case 'mcp.copy': {
          const text = message.payload?.text as string;
          const label = (message.payload?.label as string) || '内容';
          if (!text) {
            return;
          }
          await vscode.env.clipboard.writeText(text);
          vscode.window.setStatusBarMessage(`${label}已复制`, 1500);
          break;
        }
        case 'mcp.insert': {
          const text = message.payload?.text as string;
          const label = (message.payload?.label as string) || '内容';
          if (!text) {
            return;
          }
          const editor = vscode.window.activeTextEditor;
          if (editor) {
            await editor.edit((editBuilder) => {
              editBuilder.replace(editor.selection, text);
            });
          } else {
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
          const text = message.payload?.text as string;
          const label = (message.payload?.label as string) || '内容';
          if (!text?.trim()) {
            return;
          }
          await vscode.env.clipboard.writeText(text);
          vscode.window.setStatusBarMessage(`${label}已复制`, 1500);
          break;
        }
        case 'quick.insert': {
          const text = message.payload?.text as string;
          const label = (message.payload?.label as string) || '内容';
          if (!text?.trim()) {
            return;
          }
          const editor = vscode.window.activeTextEditor;
          if (editor) {
            await editor.edit((editBuilder) => {
              editBuilder.replace(editor.selection, text);
            });
          } else {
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
          const mode = (message.payload?.mode as 'absolute' | 'relative') || 'relative';
          const action = (message.payload?.action as 'copy' | 'insert') || 'copy';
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
          } else {
            await editor.edit((editBuilder) => {
              editBuilder.replace(editor.selection, output);
            });
            vscode.window.setStatusBarMessage(`${label}已插入`, 1500);
          }
          break;
        }
        case 'plan.add': {
          const listType = message.payload?.listType as 'daily' | 'weekly';
          const text = message.payload?.text as string;
          const details = (message.payload?.details as string) ?? '';
          const priorityValue = message.payload?.priority as number | undefined;
          const priority = Number.isFinite(priorityValue) ? priorityValue : undefined;
          if (!listType || !text) {
            return;
          }
          await addPlanItem(this.context, listType, text, details, priority);
          const plansData = await getPlans(this.context);
          const plans = { daily: plansData.daily, weekly: plansData.weekly };
          webview.postMessage({ command: 'plans.updated', payload: { plans } });
          break;
        }
        case 'plan.seed': {
          const listType = (message.payload?.listType as 'daily' | 'weekly') ?? 'daily';
          if (listType === 'daily') {
            await addPlanItem(
              this.context,
              'daily',
              '整理今日优先级',
              '列出 3 件最重要的事情并确认完成标准',
              2
            );
            await addPlanItem(
              this.context,
              'daily',
              '完成翻译功能自测',
              '覆盖中英互译、选区翻译与替换',
              1
            );
          } else {
            await addPlanItem(
              this.context,
              'weekly',
              '整理周报要点',
              '输出里程碑/风险/下周计划',
              2
            );
            await addPlanItem(
              this.context,
              'weekly',
              '回顾计划看板',
              '调整优先级并清理已完成事项',
              3
            );
          }
          const plansData = await getPlans(this.context);
          const plans = { daily: plansData.daily, weekly: plansData.weekly };
          webview.postMessage({ command: 'plans.updated', payload: { plans } });
          break;
        }
        case 'plan.toggle': {
          const listType = message.payload?.listType as 'daily' | 'weekly';
          const id = message.payload?.id as string;
          const done = message.payload?.done as boolean;
          if (!listType || !id) {
            return;
          }
          await togglePlanItem(this.context, listType, id, Boolean(done));
          const plansData = await getPlans(this.context);
          const plans = { daily: plansData.daily, weekly: plansData.weekly };
          webview.postMessage({ command: 'plans.updated', payload: { plans } });
          break;
        }
        case 'plan.delete': {
          const listType = message.payload?.listType as 'daily' | 'weekly';
          const id = message.payload?.id as string;
          if (!listType || !id) {
            return;
          }
          await deletePlanItem(this.context, listType, id);
          const plansData = await getPlans(this.context);
          const plans = { daily: plansData.daily, weekly: plansData.weekly };
          webview.postMessage({ command: 'plans.updated', payload: { plans } });
          break;
        }
        case 'translate.run': {
          const text = message.payload?.text as string;
          const settings = getSettings();
          const from =
            (message.payload?.from as string | undefined) ||
            settings.niutransDefaultFrom ||
            'zh';
          const to =
            (message.payload?.to as string | undefined) ||
            settings.niutransDefaultTo ||
            'en';
          if (!text) {
            return;
          }
          const result = await translateText(settings, from, to, text);
          webview.postMessage({
            command: 'translate.result',
            payload: { text: result.tgtText }
          });
          break;
        }
        case 'translate.autoCopy': {
          const payloadText = message.payload?.text as string;
          const settings = getSettings();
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
          const result = await translateText(settings, from, to, text);
          await vscode.env.clipboard.writeText(result.tgtText);
          webview.postMessage({
            command: 'translate.result',
            payload: { text: result.tgtText }
          });
          vscode.window.setStatusBarMessage('已翻译并复制到剪贴板', 1500);
          break;
        }
        case 'translate.selection': {
          const payloadText = message.payload?.text as string;
          const settings = getSettings();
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
          const result = await translateText(settings, from, to, text);
          webview.postMessage({
            command: 'translate.result',
            payload: { text: result.tgtText }
          });
          vscode.window.setStatusBarMessage('已翻译', 1500);
          break;
        }
        case 'translate.copy': {
          const text = message.payload?.text as string;
          if (text) {
            await vscode.env.clipboard.writeText(text);
            vscode.window.setStatusBarMessage('已复制到剪贴板', 1500);
          }
          break;
        }
        case 'translate.replace': {
          const text = message.payload?.text as string;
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
          const text = message.payload?.text as string;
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
          const actionId = message.payload?.id as string | undefined;
          if (!actionId) {
            return;
          }

          if (actionId === 'prompt.insert') {
            const prompts = await listPrompts(this.context);
            if (prompts.length === 0) {
              vscode.window.showInformationMessage('还没有提示词，请先新建。');
              return;
            }

            const preferredId = message.payload?.promptId as string | undefined;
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
            const listPick = await vscode.window.showQuickPick(
              [
                { label: '每日计划', value: 'daily' as const },
                { label: '每周计划', value: 'weekly' as const }
              ],
              { placeHolder: '选择计划类型' }
            );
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

            const details =
              (await vscode.window.showInputBox({
                prompt: '输入任务详情（可选）',
                placeHolder: '补充说明或执行步骤',
                ignoreFocusOut: true
              })) ?? '';

            const priorityPick = await vscode.window.showQuickPick(
              [
                { label: '优先级 1（最高）', value: 1 },
                { label: '优先级 2', value: 2 },
                { label: '优先级 3（默认）', value: 3 },
                { label: '优先级 4', value: 4 },
                { label: '优先级 5（最低）', value: 5 }
              ],
              { placeHolder: '选择优先级（1 最高）', ignoreFocusOut: true }
            );

            await addPlanItem(
              this.context,
              listPick.value,
              text.trim(),
              details.trim(),
              priorityPick?.value
            );
            const plansData = await getPlans(this.context);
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

            const settings = getSettings();
            const hasChinese = /[\u4e00-\u9fa5]/.test(text);
            const from = hasChinese ? 'zh' : 'en';
            const to = hasChinese ? 'en' : 'zh';
            const result = await translateText(settings, from, to, text);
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
    } catch (error) {
      const messageText = error instanceof Error ? error.message : '发生未知错误';
      webview.postMessage({
        command: 'error',
        payload: { message: messageText, command: message.command }
      });
      vscode.window.showErrorMessage(messageText);
    }
  }

  private getWebviewHtml(webview: vscode.Webview): string {
    const htmlPath = vscode.Uri.joinPath(
      this.extensionUri,
      ...WEBVIEW_ROOT,
      'index.html'
    );

    let html = '';

    try {
      html = fs.readFileSync(htmlPath.fsPath, 'utf8');
    } catch (error) {
      return this.getFallbackHtml(webview);
    }

    const csp = [
      "default-src 'none'",
      `img-src ${webview.cspSource} https: data:`,
      `script-src ${webview.cspSource}`,
      `style-src ${webview.cspSource} 'unsafe-inline'`,
      `font-src ${webview.cspSource}`
    ].join('; ');

    html = html.replace(
      '</head>',
      `<meta http-equiv="Content-Security-Policy" content="${csp}"></head>`
    );

    return this.rewriteResourceUris(webview, html);
  }

  private rewriteResourceUris(webview: vscode.Webview, html: string): string {
    return html.replace(/(src|href)="(.*?)"/g, (match, attr, value) => {
      if (
        value.startsWith('http') ||
        value.startsWith('data:') ||
        value.startsWith('#')
      ) {
        return match;
      }

      const normalized = value.replace(/^\.\//, '').replace(/^\//, '');
      const resourceUri = webview.asWebviewUri(
        vscode.Uri.joinPath(this.extensionUri, ...WEBVIEW_ROOT, normalized)
      );

      return `${attr}="${resourceUri}"`;
    });
  }

  private getFallbackHtml(webview: vscode.Webview): string {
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
