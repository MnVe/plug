import React, { useEffect, useMemo, useState } from 'react';
import IconButton from '../common/IconButton';

export type PromptHistoryItem = {
  id: string;
  content: string;
  updatedAt: string;
};

export type PromptItem = {
  id: string;
  title: string;
  category: string;
  content: string;
  history?: PromptHistoryItem[];
  createdAt: string;
  updatedAt: string;
};

type PromptLibraryProps = {
  prompts: PromptItem[];
  selectedId: string | null;
  filterText: string;
  optimizingId: string | null;
  onSelect: (id: string | null) => void;
  onCreate: () => void;
  onSeed: () => void;
  onSave: (id: string, title: string, category: string, content: string) => void;
  onDelete: (id: string) => void;
  onOptimize: (id: string, content: string) => void;
  onCopyContent: (content: string, label: string) => void;
  onRestore: (id: string, historyId: string) => void;
  onDeleteHistory: (id: string, historyId: string) => void;
};

const DEFAULT_CATEGORY = '未分类';

const normalizeCategory = (value: string | undefined) => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : DEFAULT_CATEGORY;
};

const PromptLibrary = ({
  prompts,
  selectedId,
  filterText,
  optimizingId,
  onSelect,
  onCreate,
  onSeed,
  onSave,
  onDelete,
  onOptimize,
  onCopyContent,
  onRestore,
  onDeleteHistory
}: PromptLibraryProps) => {
  const normalizedFilter = filterText.trim().toLowerCase();
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortMode, setSortMode] = useState<'updated_desc' | 'updated_asc'>('updated_desc');
  const categoryOptions = useMemo(() => {
    const set = new Set<string>();
    prompts.forEach((item) => {
      set.add(normalizeCategory(item.category));
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'zh-CN'));
  }, [prompts]);

  useEffect(() => {
    if (categoryFilter !== 'all' && !categoryOptions.includes(categoryFilter)) {
      setCategoryFilter('all');
    }
  }, [categoryFilter, categoryOptions]);

  const filtered = useMemo(() => {
    return prompts.filter((item) => {
      const matchesText = normalizedFilter
        ? item.title.toLowerCase().includes(normalizedFilter) ||
          item.content.toLowerCase().includes(normalizedFilter)
        : true;
      const matchesCategory =
        categoryFilter === 'all' || normalizeCategory(item.category) === categoryFilter;

      return matchesText && matchesCategory;
    });
  }, [prompts, normalizedFilter, categoryFilter]);

  const sorted = useMemo(() => {
    const list = [...filtered];
    return list.sort((a, b) => {
      const aTime = new Date(a.updatedAt).getTime();
      const bTime = new Date(b.updatedAt).getTime();
      const delta = (Number.isNaN(aTime) ? 0 : aTime) - (Number.isNaN(bTime) ? 0 : bTime);
      return sortMode === 'updated_asc' ? delta : -delta;
    });
  }, [filtered, sortMode]);

  const selected = selectedId ? prompts.find((item) => item.id === selectedId) ?? null : null;
  const [draftTitle, setDraftTitle] = useState('');
  const [draftCategory, setDraftCategory] = useState(DEFAULT_CATEGORY);
  const [draftContent, setDraftContent] = useState('');
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null);

  useEffect(() => {
    if (selected) {
      setDraftTitle(selected.title);
      setDraftCategory(normalizeCategory(selected.category));
      setDraftContent(selected.content);
    } else {
      setDraftTitle('');
      setDraftCategory(DEFAULT_CATEGORY);
      setDraftContent('');
    }
  }, [selected?.id, selected?.title, selected?.category, selected?.content]);

  useEffect(() => {
    setExpandedHistoryId(null);
  }, [selected?.id, selected?.updatedAt]);

  const isOptimizing = Boolean(selectedId && optimizingId === selectedId);
  const historyItems = selected?.history ?? [];
  const hasHistory = historyItems.length > 0;

  if (prompts.length === 0) {
    return (
      <div className="empty-state">
        <p>还没有提示词，请先新建。</p>
        <IconButton label="新建提示词" kind="primary" onClick={onCreate} />
        <IconButton label="一键示例" onClick={onSeed} />
      </div>
    );
  }

  if (!selected) {
    return (
      <div className="prompt-history">
        <div className="prompt-history-header">
          <div className="prompt-history-title">历史提示词</div>
          <IconButton label="新建提示词" kind="primary" onClick={onCreate} />
        </div>
        <div className="prompt-filters">
          <label>
            <span>分类</span>
            <select
              className="select"
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
            >
              <option value="all">全部</option>
              {categoryOptions.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>更新时间</span>
            <select
              className="select"
              value={sortMode}
              onChange={(event) => setSortMode(event.target.value as typeof sortMode)}
            >
              <option value="updated_desc">最新优先</option>
              <option value="updated_asc">最早优先</option>
            </select>
          </label>
          <div className="prompt-filter-actions">
            <IconButton
              label="重置"
              small
              onClick={() => {
                setCategoryFilter('all');
                setSortMode('updated_desc');
              }}
            />
          </div>
        </div>
        <div className="prompt-list">
          {sorted.map((item) => (
            <button
              key={item.id}
              type="button"
              className="prompt-item"
              onClick={() => onSelect(item.id)}
            >
              <div className="prompt-title">{item.title}</div>
            </button>
          ))}
          {sorted.length === 0 ? <div className="empty-state">没有匹配项。</div> : null}
        </div>
      </div>
    );
  }

  return (
    <div className="prompt-detail">
      <div className="prompt-detail-header sticky-header">
        <div>
          <div className="prompt-detail-title">{selected.title}</div>
          <div className="prompt-meta">
            分类 {normalizeCategory(selected.category)} · 更新于{' '}
            {new Date(selected.updatedAt).toLocaleString()}
          </div>
        </div>
        <div className="prompt-detail-actions">
          <IconButton label="返回历史" onClick={() => onSelect(null)} />
        </div>
      </div>
      <div className="prompt-editor">
        <div className="field">
          <span>标题</span>
          <div className="inline-copy-wrap">
            <input
              className="input is-inline-action"
              value={draftTitle}
              onChange={(event) => setDraftTitle(event.target.value)}
              placeholder="提示词标题"
            />
            <button
              type="button"
              className="inline-copy-button"
              title="复制标题"
              aria-label="复制标题"
              onClick={() => onCopyContent(draftTitle, '标题')}
              disabled={!draftTitle.trim()}
            >
              ⧉
            </button>
          </div>
        </div>
        <div className="field">
          <span>分类</span>
          <div className="inline-copy-wrap">
            <input
              className="input is-inline-action"
              value={draftCategory}
              onChange={(event) => setDraftCategory(event.target.value)}
              placeholder="例如：需求 / 翻译 / 代码审查"
              list="prompt-category-options"
            />
            <button
              type="button"
              className="inline-copy-button"
              title="复制分类"
              aria-label="复制分类"
              onClick={() => onCopyContent(draftCategory, '分类')}
              disabled={!draftCategory.trim()}
            >
              ?
            </button>
          </div>
          <datalist id="prompt-category-options">
            {categoryOptions.map((category) => (
              <option key={category} value={category} />
            ))}
          </datalist>
        </div>
        <div className="field">
          <span>内容</span>
          <div className="textarea-wrap">
            <textarea
              className="textarea is-inline-action"
              rows={8}
              value={draftContent}
              onChange={(event) => setDraftContent(event.target.value)}
              placeholder="请输入提示词内容"
            />
            <button
              type="button"
              className="textarea-copy-button"
              title="复制内容"
              aria-label="复制内容"
              onClick={() => onCopyContent(draftContent, '提示词内容')}
              disabled={!draftContent.trim()}
            >
              ⧉
            </button>
          </div>
        </div>
        <div className="toolbar">
          <IconButton
            label="保存"
            kind="primary"
            onClick={() =>
              onSave(
                selected.id,
                draftTitle,
                normalizeCategory(draftCategory),
                draftContent
              )
            }
            disabled={!draftTitle.trim()}
          />
          <IconButton
            label={isOptimizing ? '优化中...' : '优化'}
            onClick={() => onOptimize(selected.id, draftContent)}
            disabled={isOptimizing || !draftContent.trim()}
          />
          <IconButton label="删除" onClick={() => onDelete(selected.id)} />
        </div>
        <div className="prompt-history-versions">
          <div className="prompt-history-versions-header">
            <div className="prompt-history-versions-title">历史版本</div>
            <div className="prompt-meta">共 {historyItems.length} 条</div>
          </div>
          {hasHistory ? (
            <div className="prompt-history-versions-list">
              {historyItems.map((entry) => {
                const isExpanded = expandedHistoryId === entry.id;
                const preview = entry.content.replace(/\s+/g, ' ').slice(0, 80);
                return (
                  <div key={entry.id} className="prompt-history-version">
                    <div className="prompt-history-version-main">
                      <div className="prompt-history-version-title">
                        版本 · {new Date(entry.updatedAt).toLocaleString()}
                      </div>
                      <div className="prompt-preview">{preview || '（空内容）'}</div>
                    </div>
                    <div className="prompt-history-version-actions">
                      <IconButton
                        label="恢复此版本"
                        onClick={() => onRestore(selected.id, entry.id)}
                      />
                      <IconButton
                        label="删除"
                        onClick={() => onDeleteHistory(selected.id, entry.id)}
                      />
                      <IconButton
                        label={isExpanded ? '收起' : '查看'}
                        onClick={() =>
                          setExpandedHistoryId((prev) => (prev === entry.id ? null : entry.id))
                        }
                      />
                    </div>
                    {isExpanded ? (
                      <div className="textarea-wrap">
                        <textarea
                          className="textarea prompt-history-version-textarea is-inline-action"
                          rows={6}
                          value={entry.content}
                          readOnly
                        />
                        <button
                          type="button"
                          className="textarea-copy-button"
                          title="复制历史版本"
                          aria-label="复制历史版本"
                          onClick={() => onCopyContent(entry.content, '历史版本')}
                          disabled={!entry.content.trim()}
                        >
                          ⧉
                        </button>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="empty-state">暂无历史版本。</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PromptLibrary;
