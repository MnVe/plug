import React, { useEffect, useMemo, useState } from 'react';
import IconButton from '../common/IconButton';
import { PromptItem } from './PromptLibrary';

type QuickAction = {
  id:
    | 'prompt.insert'
    | 'plan.quickAdd'
    | 'translate.autoCopy'
    | 'file.path';
  label: string;
};

export const QUICK_ACTIONS: QuickAction[] = [
  { id: 'prompt.insert', label: '预览提示词' },
  { id: 'translate.autoCopy', label: '自动翻译' },
  { id: 'plan.quickAdd', label: '新增计划' },
  { id: 'file.path', label: '文件路径' }
];

type QuickActionsProps = {
  prompts: PromptItem[];
  selectedPromptId: string | null;
  onInsertPrompt: (promptId: string) => void;
  onSeedPrompt: () => void;
  onPlanAdd: (
    listType: 'daily' | 'weekly',
    plan: { text: string; details: string; priority: number }
  ) => void;
  onTranslateAutoCopy: (text?: string) => void;
  onTranslateSelection: () => void;
  translateSource: string;
  translateResult: string;
  onReplaceResult: (text: string) => void;
  isTranslating: boolean;
  onPathAction: (mode: 'absolute' | 'relative', action: 'copy' | 'insert') => void;
  onCopyContent: (content: string, label: string) => void;
};

const QuickActions = ({
  prompts,
  selectedPromptId,
  onInsertPrompt,
  onSeedPrompt,
  onPlanAdd,
  onTranslateAutoCopy,
  onTranslateSelection,
  translateSource,
  translateResult,
  onReplaceResult,
  isTranslating,
  onPathAction,
  onCopyContent
}: QuickActionsProps) => {
  const [promptId, setPromptId] = useState('');
  const [planType, setPlanType] = useState<'daily' | 'weekly'>('daily');
  const [planTitle, setPlanTitle] = useState('');
  const [planDetails, setPlanDetails] = useState('');
  const [planPriority, setPlanPriority] = useState(3);
  const [translateText, setTranslateText] = useState('');
  const [pathMode, setPathMode] = useState<'absolute' | 'relative'>('relative');

  const promptOptions = useMemo(() => prompts, [prompts]);

  useEffect(() => {
    if (selectedPromptId && prompts.some((item) => item.id === selectedPromptId)) {
      setPromptId(selectedPromptId);
      return;
    }
    setPromptId(prompts[0]?.id ?? '');
  }, [selectedPromptId, prompts]);

  useEffect(() => {
    if (translateSource.trim() && translateSource !== translateText) {
      setTranslateText(translateSource);
    }
  }, [translateSource, translateText]);

  const handlePlanSubmit = () => {
    if (!planTitle.trim()) {
      return;
    }
    onPlanAdd(planType, {
      text: planTitle.trim(),
      details: planDetails.trim(),
      priority: planPriority
    });
    setPlanTitle('');
    setPlanDetails('');
    setPlanPriority(3);
  };

  const handleTranslateSubmit = () => {
    if (!translateText.trim()) {
      return;
    }
    onTranslateAutoCopy(translateText.trim());
  };

  return (
    <div className="quick-actions">
      <div className="quick-card">
        <div className="quick-card-header">
          <div className="quick-card-title">预览提示词</div>
        </div>
        {promptOptions.length === 0 ? (
          <div className="quick-card-empty">
            暂无提示词，建议先生成示例。
            <div className="quick-card-actions">
              <IconButton label="一键示例" small kind="primary" onClick={onSeedPrompt} />
            </div>
          </div>
        ) : (
          <>
            <select
              className="select"
              value={promptId}
              onChange={(event) => setPromptId(event.target.value)}
            >
              {promptOptions.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title || '未命名提示词'}
                </option>
              ))}
            </select>
            <div className="quick-card-actions">
              <IconButton
                label="预览"
                kind="primary"
                onClick={() => promptId && onInsertPrompt(promptId)}
                disabled={!promptId}
              />
            </div>
          </>
        )}
      </div>

      <div className="quick-card">
        <div className="quick-card-header">
          <div className="quick-card-title">自动翻译</div>
        </div>
        <div className="quick-form">
          <div className="textarea-wrap">
            <textarea
              className="textarea is-inline-action"
              rows={4}
              value={translateText}
              onChange={(event) => setTranslateText(event.target.value)}
              placeholder="输入或粘贴需要翻译的文本"
            />
            <button
              type="button"
              className="textarea-copy-button"
              title="复制原文"
              aria-label="复制原文"
              onClick={() => onCopyContent(translateText, '原文')}
              disabled={!translateText.trim()}
            >
              ⧉
            </button>
          </div>
          <div className="quick-card-actions">
            <IconButton
              label={isTranslating ? '翻译中...' : '翻译选区'}
              small
              onClick={onTranslateSelection}
              disabled={isTranslating}
            />
            <IconButton
              label="翻译文本"
              kind="primary"
              onClick={handleTranslateSubmit}
              disabled={isTranslating || !translateText.trim()}
            />
          </div>
          <div className="quick-hint">输入框右上角可快速复制内容</div>
          <div className="textarea-wrap">
            <textarea
              className="textarea is-result is-inline-action"
              rows={4}
              value={translateResult}
              onChange={() => undefined}
              placeholder="翻译结果将显示在这里"
              readOnly
            />
            <button
              type="button"
              className="textarea-copy-button"
              title="复制译文"
              aria-label="复制译文"
              onClick={() => onCopyContent(translateResult, '译文')}
              disabled={!translateResult.trim()}
            >
              ⧉
            </button>
          </div>
          <div className="quick-row">
            <IconButton
              label="替换选区"
              small
              onClick={() => onReplaceResult(translateResult)}
              disabled={!translateResult.trim()}
            />
          </div>
        </div>
      </div>

      <div className="quick-card">
        <div className="quick-card-header">
          <div className="quick-card-title">新增计划</div>
          <div className="quick-toggle">
            <button
              type="button"
              className={`tab ${planType === 'daily' ? 'is-active' : ''}`}
              onClick={() => setPlanType('daily')}
            >
              每日
            </button>
            <button
              type="button"
              className={`tab ${planType === 'weekly' ? 'is-active' : ''}`}
              onClick={() => setPlanType('weekly')}
            >
              每周
            </button>
          </div>
        </div>
        <div className="quick-form">
          <div className="inline-copy-wrap">
            <input
              className="input is-inline-action"
              value={planTitle}
              onChange={(event) => setPlanTitle(event.target.value)}
              placeholder="计划标题"
            />
            <button
              type="button"
              className="inline-copy-button"
              title="复制计划标题"
              aria-label="复制计划标题"
              onClick={() => onCopyContent(planTitle, '计划标题')}
              disabled={!planTitle.trim()}
            >
              ⧉
            </button>
          </div>
          <div className="textarea-wrap">
            <textarea
              className="textarea is-inline-action"
              rows={3}
              value={planDetails}
              onChange={(event) => setPlanDetails(event.target.value)}
              placeholder="任务详情（可选）"
            />
            <button
              type="button"
              className="textarea-copy-button"
              title="复制任务详情"
              aria-label="复制任务详情"
              onClick={() => onCopyContent(planDetails, '任务详情')}
              disabled={!planDetails.trim()}
            >
              ⧉
            </button>
          </div>
          <div className="quick-row">
            <select
              className="select"
              value={planPriority}
              onChange={(event) => setPlanPriority(Number(event.target.value))}
            >
              <option value={1}>优先级 1</option>
              <option value={2}>优先级 2</option>
              <option value={3}>优先级 3</option>
              <option value={4}>优先级 4</option>
              <option value={5}>优先级 5</option>
            </select>
            <IconButton label="新增" kind="primary" small onClick={handlePlanSubmit} />
          </div>
        </div>
      </div>

      <div className="quick-card">
        <div className="quick-card-header">
          <div className="quick-card-title">文件路径</div>
        </div>
        <div className="quick-form">
          <div className="quick-row">
            <select
              className="select"
              value={pathMode}
              onChange={(event) => setPathMode(event.target.value as 'absolute' | 'relative')}
            >
              <option value="relative">相对路径</option>
              <option value="absolute">绝对路径</option>
            </select>
            <IconButton
              label="复制路径"
              small
              onClick={() => onPathAction(pathMode, 'copy')}
            />
            <IconButton
              label="插入路径"
              small
              onClick={() => onPathAction(pathMode, 'insert')}
            />
          </div>
          <div className="quick-card-empty">从当前活动文件获取路径</div>
        </div>
      </div>
    </div>
  );
};

export default QuickActions;
