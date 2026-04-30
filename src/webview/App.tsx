import React, { useEffect, useMemo, useState } from 'react';
import TopBar from './components/common/TopBar';
import SectionPanel from './components/common/SectionPanel';
import QuickActions, { QUICK_ACTIONS } from './components/sections/QuickActions';
import PromptLibrary, { PromptItem } from './components/sections/PromptLibrary';
import PlanDashboard, { PlanItem } from './components/sections/PlanDashboard';
import Translator, { TranslateDirection } from './components/sections/Translator';
import McpLibrary, { McpItem } from './components/sections/McpLibrary';
import SpecialInfo, { SpecialInfoItem } from './components/sections/SpecialInfo';
import Services, { ApiKeyItem, ServiceItem } from './components/sections/Services';
import IconButton from './components/common/IconButton';
import { getVsCodeApi } from './utils/vscode';

type SectionId =
  | 'quick'
  | 'prompts'
  | 'plan'
  | 'translator'
  | 'services'
  | 'special'
  | 'mcp';

type PlanData = {
  daily: PlanItem[];
  weekly: PlanItem[];
};

type SettingsSummary = {
  niutransConfigured: boolean;
  sparkConfigured: boolean;
};

type WorkflowSettings = {
  niutransAppId: string;
  niutransApiKey: string;
  niutransDefaultFrom: string;
  niutransDefaultTo: string;
  sparkMode: 'websocket' | 'http';
  sparkAppId: string;
  sparkApiKey: string;
  sparkApiSecret: string;
  sparkAssistantId: string;
  sparkDomain: string;
  sparkTemperature: number;
  sparkTopK: number;
  sparkMaxTokens: number;
};

const EMPTY_SETTINGS: WorkflowSettings = {
  niutransAppId: '',
  niutransApiKey: '',
  niutransDefaultFrom: 'zh',
  niutransDefaultTo: 'en',
  sparkMode: 'websocket',
  sparkAppId: '',
  sparkApiKey: '',
  sparkApiSecret: '',
  sparkAssistantId: '',
  sparkDomain: 'generalv3.5',
  sparkTemperature: 0.5,
  sparkTopK: 4,
  sparkMaxTokens: 2048
};

const EMPTY_PLANS: PlanData = { daily: [], weekly: [] };

const App = () => {
  const vscode = getVsCodeApi();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<SectionId | null>('quick');
  const [density, setDensity] = useState('comfortable');
  const [animationLevel, setAnimationLevel] = useState('full');
  const [statusMessage, setStatusMessage] = useState('正在加载数据...');
  const [isBooted, setIsBooted] = useState(false);
  const [prompts, setPrompts] = useState<PromptItem[]>([]);
  const [selectedPromptId, setSelectedPromptId] = useState<string | null>(null);
  const [optimizingPromptId, setOptimizingPromptId] = useState<string | null>(null);
  const [plans, setPlans] = useState<PlanData>(EMPTY_PLANS);
  const [translateSource, setTranslateSource] = useState('');
  const [translateResult, setTranslateResult] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);
  const [specialInfos, setSpecialInfos] = useState<SpecialInfoItem[]>([]);
  const [selectedSpecialId, setSelectedSpecialId] = useState<string | null>(null);
  const [optimizingSpecialId, setOptimizingSpecialId] = useState<string | null>(null);
  const [mcpItems, setMcpItems] = useState<McpItem[]>([]);
  const [selectedMcpId, setSelectedMcpId] = useState<string | null>(null);
  const [optimizingMcpDescriptionId, setOptimizingMcpDescriptionId] = useState<string | null>(
    null
  );
  const [optimizingMcpExampleId, setOptimizingMcpExampleId] = useState<string | null>(null);
  const [settings, setSettings] = useState<WorkflowSettings>(EMPTY_SETTINGS);
  const [settingsDraft, setSettingsDraft] = useState<WorkflowSettings>(EMPTY_SETTINGS);
  const [settingsSummary, setSettingsSummary] = useState<SettingsSummary>({
    niutransConfigured: false,
    sparkConfigured: false
  });
  const [apiKeys, setApiKeys] = useState<ApiKeyItem[]>([]);
  const [selectedApiKeyId, setSelectedApiKeyId] = useState<string | null>(null);
  const services = useMemo<ServiceItem[]>(
    () => [
      {
        id: 'niutrans',
        name: '小牛翻译',
        meta: '文本翻译',
        configured: settingsSummary.niutransConfigured
      },
      {
        id: 'spark',
        name: '讯飞星火',
        meta: '提示词优化',
        configured: settingsSummary.sparkConfigured
      }
    ],
    [settingsSummary]
  );
  const servicesTotal = services.length;
  const configuredServices = services.filter((service) => service.configured).length;

  useEffect(() => {
    setSettingsDraft(settings);
  }, [settings]);

  const sections = useMemo(
    () => [
      { id: 'quick' as const, label: '快捷指令', badge: `${QUICK_ACTIONS.length}` },
      { id: 'prompts' as const, label: '提示词库', badge: `${prompts.length}` },
      {
        id: 'plan' as const,
        label: '计划看板',
        badge: `${plans.daily.length + plans.weekly.length}`
      },
      { id: 'special' as const, label: '其他信息', badge: `${specialInfos.length}` },
      { id: 'mcp' as const, label: 'MCP 管理', badge: `${mcpItems.length}` },
      {
        id: 'translator' as const,
        label: '翻译助手',
        badge: settingsSummary.niutransConfigured ? '已配置' : '待配置'
      },
      {
        id: 'services' as const,
        label: '服务配置',
        badge: `${configuredServices}/${servicesTotal}`
      }
    ],
    [
      prompts.length,
      plans.daily.length,
      plans.weekly.length,
      specialInfos.length,
      mcpItems.length,
      settingsSummary.niutransConfigured,
      settingsSummary.sparkConfigured,
      configuredServices,
      servicesTotal
    ]
  );

  const activeSectionConfig = sections.find((section) => section.id === activeSection) ?? null;

  useEffect(() => {
    const handler = (event: MessageEvent) => {
      const message = event.data;
      if (!message || typeof message !== 'object') {
        return;
      }

      switch (message.command) {
        case 'boot': {
          const bootPrompts = message.payload?.prompts ?? [];
          setPrompts(bootPrompts);
          setSelectedPromptId((current) => {
            if (!current) {
              return null;
            }
            return bootPrompts.some((item: PromptItem) => item.id === current)
              ? current
              : null;
          });
          setPlans(message.payload?.plans ?? EMPTY_PLANS);
          const bootSpecialInfos = message.payload?.specialInfos ?? [];
          setSpecialInfos(bootSpecialInfos);
          setSelectedSpecialId((current) => {
            if (!current) {
              return null;
            }
            return bootSpecialInfos.some((item: SpecialInfoItem) => item.id === current)
              ? current
              : null;
          });
          const bootMcpItems = message.payload?.mcpItems ?? [];
          setMcpItems(bootMcpItems);
          setSelectedMcpId((current) => {
            if (!current) {
              return null;
            }
            return bootMcpItems.some((item: McpItem) => item.id === current)
              ? current
              : null;
          });
          const bootApiKeys = message.payload?.apiKeys ?? [];
          setApiKeys(bootApiKeys);
          setSelectedApiKeyId((current) => {
            if (!current) {
              return null;
            }
            return bootApiKeys.some((item: ApiKeyItem) => item.id === current)
              ? current
              : null;
          });
          setSettings(message.payload?.settings ?? EMPTY_SETTINGS);
          setSettingsSummary(
            message.payload?.settingsSummary ?? { niutransConfigured: false, sparkConfigured: false }
          );
          setIsBooted(true);
          setStatusMessage('已连接');
          break;
        }
        case 'prompts.updated': {
          const nextPrompts = message.payload?.prompts ?? [];
          setPrompts(nextPrompts);
          setSelectedPromptId((current) => {
            if (current && nextPrompts.some((item: PromptItem) => item.id === current)) {
              return current;
            }
            return null;
          });
          break;
        }
        case 'prompt.created': {
          const id = message.payload?.id as string;
          if (id) {
            setSelectedPromptId(id);
          }
          break;
        }
        case 'prompt.optimized': {
          setOptimizingPromptId(null);
          setStatusMessage('提示词已优化');
          break;
        }
        case 'prompt.reverted':
        case 'prompt.restored': {
          setStatusMessage('已恢复历史版本');
          break;
        }
        case 'plans.updated': {
          setPlans(message.payload?.plans ?? EMPTY_PLANS);
          break;
        }
        case 'special.updated': {
          const nextItems = message.payload?.items ?? [];
          setSpecialInfos(nextItems);
          setSelectedSpecialId((current) => {
            if (current && nextItems.some((item: SpecialInfoItem) => item.id === current)) {
              return current;
            }
            return null;
          });
          break;
        }
        case 'special.created': {
          const id = message.payload?.id as string;
          if (id) {
            setSelectedSpecialId(id);
          }
          break;
        }
        case 'special.optimized': {
          setOptimizingSpecialId(null);
          setStatusMessage('详细信息已优化');
          break;
        }
        case 'special.detailsRestored': {
          setStatusMessage('已恢复详细信息历史版本');
          break;
        }
        case 'mcp.updated': {
          const nextItems = message.payload?.items ?? [];
          setMcpItems(nextItems);
          setSelectedMcpId((current) => {
            if (current && nextItems.some((item: McpItem) => item.id === current)) {
              return current;
            }
            return null;
          });
          break;
        }
        case 'mcp.created': {
          const id = message.payload?.id as string;
          if (id) {
            setSelectedMcpId(id);
          }
          break;
        }
        case 'mcp.descriptionOptimized': {
          setOptimizingMcpDescriptionId(null);
          setStatusMessage('功能描述已生成');
          break;
        }
        case 'mcp.exampleOptimized': {
          setOptimizingMcpExampleId(null);
          setStatusMessage('示例已生成');
          break;
        }
        case 'apikey.updated': {
          const nextItems = message.payload?.items ?? [];
          setApiKeys(nextItems);
          setSelectedApiKeyId((current) => {
            if (current && nextItems.some((item: ApiKeyItem) => item.id === current)) {
              return current;
            }
            return null;
          });
          break;
        }
        case 'apikey.created': {
          const id = message.payload?.id as string;
          if (id) {
            setSelectedApiKeyId(id);
          }
          break;
        }
        case 'translate.result': {
          setTranslateResult(message.payload?.text ?? '');
          setIsTranslating(false);
          setStatusMessage('翻译完成');
          break;
        }
        case 'translate.source': {
          setTranslateSource(message.payload?.text ?? '');
          break;
        }
        case 'settings.updated': {
          setSettings(message.payload?.settings ?? EMPTY_SETTINGS);
          setSettingsSummary(
            message.payload?.settingsSummary ?? { niutransConfigured: false, sparkConfigured: false }
          );
          setStatusMessage('设置已保存');
          break;
        }
        case 'error': {
          setOptimizingPromptId(null);
          setOptimizingSpecialId(null);
          setOptimizingMcpDescriptionId(null);
          setOptimizingMcpExampleId(null);
          setIsTranslating(false);
          setStatusMessage(message.payload?.message ?? '发生错误');
          break;
        }
        default:
          break;
      }
    };

    window.addEventListener('message', handler);
    vscode.postMessage({ command: 'webviewReady' });

    return () => window.removeEventListener('message', handler);
  }, [vscode]);

  const handleSectionChange = (id: SectionId) => {
    setActiveSection((prev) => (prev === id ? null : id));
  };

  const handlePromptCreate = () => {
    vscode.postMessage({ command: 'prompt.create' });
  };

  const handlePromptSeed = () => {
    vscode.postMessage({ command: 'prompt.seed' });
    setStatusMessage('已生成示例提示词');
  };

  const handlePromptSave = (
    id: string,
    title: string,
    category: string,
    content: string
  ) => {
    vscode.postMessage({
      command: 'prompt.update',
      payload: { id, title, category, content }
    });
    setStatusMessage('提示词已保存');
  };

  const handlePromptDelete = (id: string) => {
    vscode.postMessage({ command: 'prompt.delete', payload: { id } });
    setStatusMessage('提示词已删除');
  };

  const handlePromptOptimize = (id: string, content: string) => {
    setOptimizingPromptId(id);
    setStatusMessage('正在优化提示词...');
    vscode.postMessage({ command: 'prompt.optimize', payload: { id, content } });
  };

  const handlePromptCopy = (content: string, label: string) => {
    if (!content.trim()) {
      return;
    }
    vscode.postMessage({ command: 'prompt.copy', payload: { text: content, label } });
    setStatusMessage(`${label}已复制`);
  };

  const handlePromptRestore = (id: string, historyId: string) => {
    setStatusMessage('正在恢复历史版本...');
    vscode.postMessage({ command: 'prompt.restore', payload: { id, historyId } });
  };

  const handlePromptHistoryDelete = (id: string, historyId: string) => {
    vscode.postMessage({ command: 'prompt.history.delete', payload: { id, historyId } });
    setStatusMessage('已删除历史版本');
  };

  const handleQuickPromptInsert = (promptId: string) => {
    if (!promptId) {
      return;
    }
    vscode.postMessage({ command: 'prompt.insert', payload: { id: promptId } });
    setStatusMessage('正在打开提示词预览...');
  };

  const handlePlanAdd = (
    listType: 'daily' | 'weekly',
    plan: { text: string; details: string; priority: number }
  ) => {
    vscode.postMessage({ command: 'plan.add', payload: { listType, ...plan } });
  };

  const handlePlanSeed = (listType: 'daily' | 'weekly') => {
    vscode.postMessage({ command: 'plan.seed', payload: { listType } });
    setStatusMessage('已生成示例计划');
  };

  const handlePlanToggle = (listType: 'daily' | 'weekly', id: string, done: boolean) => {
    vscode.postMessage({ command: 'plan.toggle', payload: { listType, id, done } });
  };

  const handlePlanDelete = (listType: 'daily' | 'weekly', id: string) => {
    vscode.postMessage({ command: 'plan.delete', payload: { listType, id } });
  };

  const handleQuickPlanAdd = (
    listType: 'daily' | 'weekly',
    plan: { text: string; details: string; priority: number }
  ) => {
    vscode.postMessage({ command: 'plan.add', payload: { listType, ...plan } });
    setStatusMessage('已新增计划');
  };

  const handleSpecialCreate = () => {
    vscode.postMessage({ command: 'special.create' });
  };

  const handleSpecialSeed = () => {
    vscode.postMessage({ command: 'special.seed' });
    setStatusMessage('已生成示例信息');
  };

  const handleSpecialSave = (
    id: string,
    payload: { name: string; details: string; info1: string; info2: string; info3: string }
  ) => {
    vscode.postMessage({ command: 'special.update', payload: { id, ...payload } });
    setStatusMessage('信息已保存');
  };

  const handleSpecialDelete = (id: string) => {
    vscode.postMessage({ command: 'special.delete', payload: { id } });
    setStatusMessage('信息已删除');
  };

  const handleSpecialOptimize = (
    id: string,
    details: string,
    info1: string,
    info2: string,
    info3: string
  ) => {
    setOptimizingSpecialId(id);
    setStatusMessage('正在优化详细信息...');
    vscode.postMessage({
      command: 'special.optimize',
      payload: { id, details, info1, info2, info3 }
    });
  };

  const handleSpecialCopy = (content: string, label: string) => {
    if (!content.trim()) {
      return;
    }
    vscode.postMessage({ command: 'special.copy', payload: { text: content, label } });
    setStatusMessage(`${label}已复制`);
  };

  const handleSpecialRestoreDetails = (id: string, historyId: string) => {
    setStatusMessage('正在恢复历史版本...');
    vscode.postMessage({
      command: 'special.restoreDetails',
      payload: { id, historyId }
    });
  };

  const handleSpecialHistoryDelete = (id: string, historyId: string) => {
    vscode.postMessage({
      command: 'special.details.delete',
      payload: { id, historyId }
    });
    setStatusMessage('已删除历史版本');
  };

  const handleMcpCreate = () => {
    vscode.postMessage({ command: 'mcp.create' });
  };

  const handleMcpSeed = () => {
    vscode.postMessage({ command: 'mcp.seed' });
    setStatusMessage('已生成示例 MCP');
  };

  const handleMcpSave = (
    id: string,
    payload: {
      name: string;
      description: string;
      code: string;
      compilerType: string;
      example: string;
    }
  ) => {
    if (!payload.compilerType.trim()) {
      setStatusMessage('请填写编译器类型');
      return;
    }
    vscode.postMessage({ command: 'mcp.update', payload: { id, ...payload } });
    setStatusMessage('MCP 已保存');
  };

  const handleMcpDelete = (id: string) => {
    vscode.postMessage({ command: 'mcp.delete', payload: { id } });
    setStatusMessage('MCP 已删除');
  };

  const handleMcpOptimizeDescription = (
    id: string,
    payload: { name: string; code: string; compilerType: string }
  ) => {
    setOptimizingMcpDescriptionId(id);
    setStatusMessage('正在生成功能描述...');
    vscode.postMessage({ command: 'mcp.optimizeDescription', payload: { id, ...payload } });
  };

  const handleMcpOptimizeExample = (
    id: string,
    payload: { name: string; description: string; code: string; compilerType: string }
  ) => {
    setOptimizingMcpExampleId(id);
    setStatusMessage('正在生成示例...');
    vscode.postMessage({ command: 'mcp.optimizeExample', payload: { id, ...payload } });
  };

  const handleMcpCopy = (content: string, label: string) => {
    if (!content.trim()) {
      return;
    }
    vscode.postMessage({ command: 'mcp.copy', payload: { text: content, label } });
    setStatusMessage(`${label}已复制`);
  };

  const handleMcpInsert = (content: string, label: string) => {
    if (!content.trim()) {
      return;
    }
    vscode.postMessage({ command: 'mcp.insert', payload: { text: content, label } });
    setStatusMessage(`${label}已插入`);
  };

  const handleApiKeyCreate = () => {
    vscode.postMessage({ command: 'apikey.create' });
  };

  const handleApiKeySeed = () => {
    vscode.postMessage({ command: 'apikey.seed' });
    setStatusMessage('已生成示例 API 密钥');
  };

  const handleApiKeySave = (
    id: string,
    payload: { name: string; website: string; apiKey: string; category: string }
  ) => {
    vscode.postMessage({ command: 'apikey.update', payload: { id, ...payload } });
    setStatusMessage('API 密钥已保存');
  };

  const handleApiKeyDelete = (id: string) => {
    vscode.postMessage({ command: 'apikey.delete', payload: { id } });
    setStatusMessage('API 密钥已删除');
  };

  const handleTranslate = (text: string, direction: TranslateDirection) => {
    if (!text.trim()) {
      setStatusMessage('请输入要翻译的文本');
      return;
    }

    setTranslateResult('');
    setIsTranslating(true);
    let from = settings.niutransDefaultFrom || 'zh';
    let to = settings.niutransDefaultTo || 'en';

    if (direction === 'auto') {
      const hasChinese = /[\u4e00-\u9fa5]/.test(text);
      from = hasChinese ? 'zh' : 'en';
      to = hasChinese ? 'en' : 'zh';
    } else if (direction === 'zh2en') {
      from = 'zh';
      to = 'en';
    } else if (direction === 'en2zh') {
      from = 'en';
      to = 'zh';
    }

    setStatusMessage('翻译中...');
    vscode.postMessage({ command: 'translate.run', payload: { text, from, to } });
  };

  const handleCopy = (text: string) => {
    if (!text) {
      return;
    }
    vscode.postMessage({ command: 'translate.copy', payload: { text } });
  };

  const handleReplace = (text: string) => {
    if (!text) {
      return;
    }
    vscode.postMessage({ command: 'translate.replace', payload: { text } });
  };

  const handleNewDoc = (text: string) => {
    if (!text) {
      return;
    }
    vscode.postMessage({ command: 'translate.newDoc', payload: { text } });
  };

  const handleTranslateAutoCopy = (text?: string) => {
    const input = text ?? '';
    if (!input.trim()) {
      setStatusMessage('请输入要翻译的文本');
      return;
    }

    setTranslateResult('');
    setIsTranslating(true);
    setStatusMessage('翻译中...');

    const hasChinese = /[\u4e00-\u9fa5]/.test(input);
    const from = hasChinese ? 'zh' : 'en';
    const to = hasChinese ? 'en' : 'zh';
    vscode.postMessage({ command: 'translate.run', payload: { text: input, from, to } });
  };

  const handleTranslateSelection = () => {
    setTranslateResult('');
    setIsTranslating(true);
    setStatusMessage('翻译中...');
    vscode.postMessage({ command: 'translate.selection', payload: {} });
  };

  const handleTranslateClear = () => {
    setTranslateResult('');
    setStatusMessage('已清空翻译内容');
  };

  const handleQuickPath = (mode: 'absolute' | 'relative', action: 'copy' | 'insert') => {
    vscode.postMessage({ command: 'quick.path', payload: { mode, action } });
    setStatusMessage(action === 'copy' ? '正在复制路径...' : '正在插入路径...');
  };

  const handleClipboardCopy = (content: string, label: string) => {
    if (!content.trim()) {
      return;
    }
    vscode.postMessage({ command: 'quick.copy', payload: { text: content, label } });
    setStatusMessage(`${label}已复制`);
  };

  const renderActiveSection = () => {
    if (!isBooted) {
      return (
        <div className="empty-state">
          <p>数据加载中...</p>
        </div>
      );
    }

    switch (activeSection) {
      case 'quick':
        return (
          <QuickActions
            prompts={prompts}
            selectedPromptId={selectedPromptId}
            onInsertPrompt={handleQuickPromptInsert}
            onSeedPrompt={handlePromptSeed}
            onPlanAdd={handleQuickPlanAdd}
            onTranslateAutoCopy={handleTranslateAutoCopy}
            onTranslateSelection={handleTranslateSelection}
            translateSource={translateSource}
            translateResult={translateResult}
            onReplaceResult={handleReplace}
            isTranslating={isTranslating}
            onPathAction={handleQuickPath}
            onCopyContent={handleClipboardCopy}
          />
        );
      case 'prompts':
        return (
          <PromptLibrary
            prompts={prompts}
            selectedId={selectedPromptId}
            filterText=""
            optimizingId={optimizingPromptId}
            onSelect={setSelectedPromptId}
            onCreate={handlePromptCreate}
            onSeed={handlePromptSeed}
            onSave={handlePromptSave}
            onDelete={handlePromptDelete}
            onOptimize={handlePromptOptimize}
            onCopyContent={handlePromptCopy}
            onRestore={handlePromptRestore}
            onDeleteHistory={handlePromptHistoryDelete}
          />
        );
      case 'plan':
        return (
          <PlanDashboard
            daily={plans.daily}
            weekly={plans.weekly}
            onAdd={handlePlanAdd}
            onToggle={handlePlanToggle}
            onDelete={handlePlanDelete}
            onCopyContent={handleClipboardCopy}
            onSeed={handlePlanSeed}
          />
        );
      case 'special':
        return (
          <SpecialInfo
            items={specialInfos}
            selectedId={selectedSpecialId}
            filterText=""
            optimizingId={optimizingSpecialId}
            onSelect={setSelectedSpecialId}
            onCreate={handleSpecialCreate}
            onSeed={handleSpecialSeed}
            onSave={handleSpecialSave}
            onDelete={handleSpecialDelete}
            onOptimize={handleSpecialOptimize}
            onCopyContent={handleSpecialCopy}
            onRestoreDetails={handleSpecialRestoreDetails}
            onDeleteHistory={handleSpecialHistoryDelete}
          />
        );
      case 'mcp':
        return (
          <McpLibrary
            items={mcpItems}
            selectedId={selectedMcpId}
            filterText=""
            optimizingDescriptionId={optimizingMcpDescriptionId}
            optimizingExampleId={optimizingMcpExampleId}
            onSelect={setSelectedMcpId}
            onCreate={handleMcpCreate}
            onSeed={handleMcpSeed}
            onSave={handleMcpSave}
            onDelete={handleMcpDelete}
            onCopy={handleMcpCopy}
            onInsert={handleMcpInsert}
            onOptimizeDescription={handleMcpOptimizeDescription}
            onOptimizeExample={handleMcpOptimizeExample}
          />
        );
      case 'translator':
        return (
          <Translator
            sourceText={translateSource}
            resultText={translateResult}
            isTranslating={isTranslating}
            onTranslate={handleTranslate}
            onTranslateSelection={handleTranslateSelection}
            onClearResult={handleTranslateClear}
            onCopy={handleCopy}
            onReplace={handleReplace}
            onNewDoc={handleNewDoc}
          />
        );
      case 'services':
        return (
          <Services
            services={services}
            apiKeys={apiKeys}
            selectedApiKeyId={selectedApiKeyId}
            onSelectApiKey={setSelectedApiKeyId}
            onCreateApiKey={handleApiKeyCreate}
            onSeedApiKey={handleApiKeySeed}
            onSaveApiKey={handleApiKeySave}
            onDeleteApiKey={handleApiKeyDelete}
            onCopyContent={handleClipboardCopy}
          />
        );
      default:
        return (
          <div className="empty-state">
            <p>请点击上方功能入口查看内容。</p>
          </div>
        );
    }
  };

  const panelActions =
    activeSection === 'prompts' ? (
      <IconButton label="新建" small onClick={handlePromptCreate} />
    ) : activeSection === 'special' ? (
      <IconButton label="新建" small onClick={handleSpecialCreate} />
    ) : activeSection === 'mcp' ? (
      <IconButton label="新建" small onClick={handleMcpCreate} />
    ) : activeSection === 'services' ? (
      <IconButton label="设置" small onClick={() => setSettingsOpen(true)} />
    ) : null;

  return (
    <div className={`app is-${density} is-card motion-${animationLevel}`}>
      <TopBar
        sections={sections}
        activeSectionId={activeSection}
        onSectionChange={handleSectionChange}
      />

      <div className="panel-area">
        {activeSectionConfig ? (
          <SectionPanel
            title={activeSectionConfig.label}
            badge={activeSectionConfig.badge}
            actions={panelActions}
          >
            {renderActiveSection()}
          </SectionPanel>
        ) : (
          renderActiveSection()
        )}
      </div>

      {settingsOpen ? (
        <div className="settings-backdrop" onClick={() => setSettingsOpen(false)} />
      ) : null}

      <div className={`settings-panel ${settingsOpen ? 'is-open' : ''}`}>
        <div className="settings-header">
          <div>
            <div className="settings-title">偏好设置</div>
            <div className="settings-subtitle">API 密钥与外观设置</div>
          </div>
          <IconButton label="关闭" onClick={() => setSettingsOpen(false)} />
        </div>
        <div className="settings-grid">
          <div className="setting-group">
            <div className="setting-group-title">小牛翻译</div>
            <label className="setting-item">
              <span>AppId</span>
              <div className="inline-copy-wrap">
                <input
                  className="input is-inline-action"
                  value={settingsDraft.niutransAppId}
                  onChange={(event) =>
                    setSettingsDraft((prev) => ({ ...prev, niutransAppId: event.target.value }))
                  }
                  placeholder="请输入 AppId"
                />
                <button
                  type="button"
                  className="inline-copy-button"
                  title="复制 AppId"
                  aria-label="复制 AppId"
                  onClick={() => handleClipboardCopy(settingsDraft.niutransAppId, '小牛AppId')}
                  disabled={!settingsDraft.niutransAppId.trim()}
                >
                  ⧉
                </button>
              </div>
            </label>
            <label className="setting-item">
              <span>ApiKey</span>
              <div className="inline-copy-wrap">
                <input
                  className="input is-inline-action"
                  type="password"
                  value={settingsDraft.niutransApiKey}
                  onChange={(event) =>
                    setSettingsDraft((prev) => ({ ...prev, niutransApiKey: event.target.value }))
                  }
                  placeholder="请输入 ApiKey"
                />
                <button
                  type="button"
                  className="inline-copy-button"
                  title="复制 ApiKey"
                  aria-label="复制 ApiKey"
                  onClick={() => handleClipboardCopy(settingsDraft.niutransApiKey, '小牛ApiKey')}
                  disabled={!settingsDraft.niutransApiKey.trim()}
                >
                  ⧉
                </button>
              </div>
            </label>
            <label className="setting-item">
              <span>默认源语言</span>
              <div className="inline-copy-wrap">
                <input
                  className="input is-inline-action"
                  value={settingsDraft.niutransDefaultFrom}
                  onChange={(event) =>
                    setSettingsDraft((prev) => ({ ...prev, niutransDefaultFrom: event.target.value }))
                  }
                  placeholder="例如 zh"
                />
                <button
                  type="button"
                  className="inline-copy-button"
                  title="复制默认源语言"
                  aria-label="复制默认源语言"
                  onClick={() =>
                    handleClipboardCopy(settingsDraft.niutransDefaultFrom, '默认源语言')
                  }
                  disabled={!settingsDraft.niutransDefaultFrom.trim()}
                >
                  ⧉
                </button>
              </div>
            </label>
            <label className="setting-item">
              <span>默认目标语言</span>
              <div className="inline-copy-wrap">
                <input
                  className="input is-inline-action"
                  value={settingsDraft.niutransDefaultTo}
                  onChange={(event) =>
                    setSettingsDraft((prev) => ({ ...prev, niutransDefaultTo: event.target.value }))
                  }
                  placeholder="例如 en"
                />
                <button
                  type="button"
                  className="inline-copy-button"
                  title="复制默认目标语言"
                  aria-label="复制默认目标语言"
                  onClick={() =>
                    handleClipboardCopy(settingsDraft.niutransDefaultTo, '默认目标语言')
                  }
                  disabled={!settingsDraft.niutransDefaultTo.trim()}
                >
                  ⧉
                </button>
              </div>
            </label>
          </div>

          <div className="setting-group">
            <div className="setting-group-title">讯飞星火</div>
            <label className="setting-item">
              <span>调用方式</span>
              <select
                className="select"
                value={settingsDraft.sparkMode}
                onChange={(event) =>
                  setSettingsDraft((prev) => ({
                    ...prev,
                    sparkMode: event.target.value as WorkflowSettings['sparkMode']
                  }))
                }
              >
                <option value="websocket">WebSocket（Web）</option>
                <option value="http">HTTP（APIPassword）</option>
              </select>
            </label>
            {settingsDraft.sparkMode === 'websocket' ? (
              <>
                <label className="setting-item">
                  <span>AppId</span>
                  <div className="inline-copy-wrap">
                    <input
                      className="input is-inline-action"
                      value={settingsDraft.sparkAppId}
                      onChange={(event) =>
                        setSettingsDraft((prev) => ({ ...prev, sparkAppId: event.target.value }))
                      }
                      placeholder="控制台 AppId"
                    />
                    <button
                      type="button"
                      className="inline-copy-button"
                      title="复制 AppId"
                      aria-label="复制 AppId"
                      onClick={() => handleClipboardCopy(settingsDraft.sparkAppId, '星火AppId')}
                      disabled={!settingsDraft.sparkAppId.trim()}
                    >
                      ⧉
                    </button>
                  </div>
                </label>
                <label className="setting-item">
                  <span>ApiKey</span>
                  <div className="inline-copy-wrap">
                    <input
                      className="input is-inline-action"
                      type="password"
                      value={settingsDraft.sparkApiKey}
                      onChange={(event) =>
                        setSettingsDraft((prev) => ({ ...prev, sparkApiKey: event.target.value }))
                      }
                      placeholder="控制台 ApiKey"
                    />
                    <button
                      type="button"
                      className="inline-copy-button"
                      title="复制 ApiKey"
                      aria-label="复制 ApiKey"
                      onClick={() => handleClipboardCopy(settingsDraft.sparkApiKey, '星火ApiKey')}
                      disabled={!settingsDraft.sparkApiKey.trim()}
                    >
                      ⧉
                    </button>
                  </div>
                </label>
                <label className="setting-item">
                  <span>ApiSecret</span>
                  <div className="inline-copy-wrap">
                    <input
                      className="input is-inline-action"
                      type="password"
                      value={settingsDraft.sparkApiSecret}
                      onChange={(event) =>
                        setSettingsDraft((prev) => ({
                          ...prev,
                          sparkApiSecret: event.target.value
                        }))
                      }
                      placeholder="控制台 ApiSecret"
                    />
                    <button
                      type="button"
                      className="inline-copy-button"
                      title="复制 ApiSecret"
                      aria-label="复制 ApiSecret"
                      onClick={() =>
                        handleClipboardCopy(settingsDraft.sparkApiSecret, '星火ApiSecret')
                      }
                      disabled={!settingsDraft.sparkApiSecret.trim()}
                    >
                      ⧉
                    </button>
                  </div>
                </label>
              </>
            ) : (
              <label className="setting-item">
                <span>APIPassword</span>
                <div className="inline-copy-wrap">
                  <input
                    className="input is-inline-action"
                    type="password"
                    value={settingsDraft.sparkApiKey}
                    onChange={(event) =>
                      setSettingsDraft((prev) => ({ ...prev, sparkApiKey: event.target.value }))
                    }
                    placeholder="HTTP 服务接口认证信息"
                  />
                  <button
                    type="button"
                    className="inline-copy-button"
                    title="复制 APIPassword"
                    aria-label="复制 APIPassword"
                    onClick={() =>
                      handleClipboardCopy(settingsDraft.sparkApiKey, '星火APIPassword')
                    }
                    disabled={!settingsDraft.sparkApiKey.trim()}
                  >
                    ⧉
                  </button>
                </div>
              </label>
            )}
            <label className="setting-item">
              <span>{settingsDraft.sparkMode === 'http' ? '模型' : 'Domain'}</span>
              <div className="inline-copy-wrap">
                <input
                  className="input is-inline-action"
                  value={settingsDraft.sparkDomain}
                  onChange={(event) =>
                    setSettingsDraft((prev) => ({ ...prev, sparkDomain: event.target.value }))
                  }
                  placeholder="generalv3.5 / generalv3 / lite"
                />
                <button
                  type="button"
                  className="inline-copy-button"
                  title="复制模型域"
                  aria-label="复制模型域"
                  onClick={() => handleClipboardCopy(settingsDraft.sparkDomain, '星火模型域')}
                  disabled={!settingsDraft.sparkDomain.trim()}
                >
                  ⧉
                </button>
              </div>
            </label>
            <label className="setting-item">
              <span>Temperature</span>
              <div className="inline-copy-wrap">
                <input
                  className="input is-inline-action"
                  type="number"
                  step="0.1"
                  value={settingsDraft.sparkTemperature}
                  onChange={(event) =>
                    setSettingsDraft((prev) => {
                      const next = Number(event.target.value);
                      return {
                        ...prev,
                        sparkTemperature: Number.isFinite(next) ? next : prev.sparkTemperature
                      };
                    })
                  }
                />
                <button
                  type="button"
                  className="inline-copy-button"
                  title="复制 Temperature"
                  aria-label="复制 Temperature"
                  onClick={() =>
                    handleClipboardCopy(
                      String(settingsDraft.sparkTemperature),
                      'Temperature'
                    )
                  }
                  disabled={Number.isNaN(settingsDraft.sparkTemperature)}
                >
                  ⧉
                </button>
              </div>
            </label>
            <label className="setting-item">
              <span>TopK</span>
              <div className="inline-copy-wrap">
                <input
                  className="input is-inline-action"
                  type="number"
                  value={settingsDraft.sparkTopK}
                  onChange={(event) =>
                    setSettingsDraft((prev) => {
                      const next = Number(event.target.value);
                      return {
                        ...prev,
                        sparkTopK: Number.isFinite(next) ? next : prev.sparkTopK
                      };
                    })
                  }
                />
                <button
                  type="button"
                  className="inline-copy-button"
                  title="复制 TopK"
                  aria-label="复制 TopK"
                  onClick={() =>
                    handleClipboardCopy(String(settingsDraft.sparkTopK), 'TopK')
                  }
                  disabled={Number.isNaN(settingsDraft.sparkTopK)}
                >
                  ⧉
                </button>
              </div>
            </label>
            <label className="setting-item">
              <span>Max Tokens</span>
              <div className="inline-copy-wrap">
                <input
                  className="input is-inline-action"
                  type="number"
                  value={settingsDraft.sparkMaxTokens}
                  onChange={(event) =>
                    setSettingsDraft((prev) => {
                      const next = Number(event.target.value);
                      return {
                        ...prev,
                        sparkMaxTokens: Number.isFinite(next) ? next : prev.sparkMaxTokens
                      };
                    })
                  }
                />
                <button
                  type="button"
                  className="inline-copy-button"
                  title="复制 Max Tokens"
                  aria-label="复制 Max Tokens"
                  onClick={() =>
                    handleClipboardCopy(String(settingsDraft.sparkMaxTokens), 'Max Tokens')
                  }
                  disabled={Number.isNaN(settingsDraft.sparkMaxTokens)}
                >
                  ⧉
                </button>
              </div>
            </label>
          </div>

          <div className="setting-group">
            <div className="setting-group-title">界面设置</div>
            <label className="setting-item">
              <span>显示密度</span>
              <select
                className="select"
                value={density}
                onChange={(event) => setDensity(event.target.value)}
              >
                <option value="compact">紧凑</option>
                <option value="comfortable">舒适</option>
                <option value="spacious">宽松</option>
              </select>
            </label>
            <label className="setting-item">
              <span>动效级别</span>
              <select
                className="select"
                value={animationLevel}
                onChange={(event) => setAnimationLevel(event.target.value)}
              >
                <option value="full">完整</option>
                <option value="reduced">减弱</option>
                <option value="off">关闭</option>
              </select>
            </label>
          </div>
        </div>
        <div className="settings-footer">
          <IconButton
            label="保存设置"
            kind="primary"
            onClick={() => vscode.postMessage({ command: 'settings.update', payload: settingsDraft })}
          />
        </div>
      </div>

      <footer className="status-bar">
        <span>{statusMessage}</span>
        <span className="status-right">
          已配置服务 {configuredServices}/{servicesTotal}
        </span>
      </footer>
    </div>
  );
};

export default App;
