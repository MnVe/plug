import React, { useEffect, useMemo, useState } from 'react';
import IconButton from '../common/IconButton';

export type McpItem = {
  id: string;
  name: string;
  description: string;
  code: string;
  compilerType: string;
  example: string;
  createdAt: string;
  updatedAt: string;
};

type McpLibraryProps = {
  items: McpItem[];
  selectedId: string | null;
  filterText: string;
  optimizingDescriptionId: string | null;
  optimizingExampleId: string | null;
  onSelect: (id: string | null) => void;
  onCreate: () => void;
  onSeed: () => void;
  onSave: (
    id: string,
    payload: {
      name: string;
      description: string;
      code: string;
      compilerType: string;
      example: string;
    }
  ) => void;
  onDelete: (id: string) => void;
  onCopy: (content: string, label: string) => void;
  onInsert: (content: string, label: string) => void;
  onOptimizeDescription: (
    id: string,
    payload: { name: string; code: string; compilerType: string }
  ) => void;
  onOptimizeExample: (
    id: string,
    payload: {
      name: string;
      description: string;
      code: string;
      compilerType: string;
    }
  ) => void;
};

const McpLibrary = ({
  items,
  selectedId,
  filterText,
  optimizingDescriptionId,
  optimizingExampleId,
  onSelect,
  onCreate,
  onSeed,
  onSave,
  onDelete,
  onCopy,
  onInsert,
  onOptimizeDescription,
  onOptimizeExample
}: McpLibraryProps) => {
  const normalizedFilter = filterText.trim().toLowerCase();
  const compilerOptions = useMemo(() => {
    const set = new Set<string>();
    items.forEach((item) => {
      if (item.compilerType.trim()) {
        set.add(item.compilerType.trim());
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'zh-CN'));
  }, [items]);
  const [compilerFilter, setCompilerFilter] = useState('all');
  const [sortMode, setSortMode] = useState<
    'compiler_asc' | 'compiler_desc' | 'updated_desc' | 'updated_asc'
  >('updated_desc');

  const filtered = useMemo(() => {
    if (!normalizedFilter) {
      return items.filter((item) =>
        compilerFilter === 'all' ? true : item.compilerType.trim() === compilerFilter
      );
    }
    return items.filter((item) => {
      if (compilerFilter !== 'all' && item.compilerType.trim() !== compilerFilter) {
        return false;
      }
      return item.name.toLowerCase().includes(normalizedFilter);
    });
  }, [items, normalizedFilter, compilerFilter]);

  const sorted = useMemo(() => {
    const list = [...filtered];
    if (sortMode === 'updated_desc' || sortMode === 'updated_asc') {
      return list.sort((a, b) => {
        const aTime = new Date(a.updatedAt).getTime();
        const bTime = new Date(b.updatedAt).getTime();
        const diff = (Number.isNaN(aTime) ? 0 : aTime) - (Number.isNaN(bTime) ? 0 : bTime);
        return sortMode === 'updated_asc' ? diff : -diff;
      });
    }
    return list.sort((a, b) => {
      const aType = a.compilerType.trim();
      const bType = b.compilerType.trim();
      const compare = aType.localeCompare(bType, 'zh-CN');
      return sortMode === 'compiler_asc' ? compare : -compare;
    });
  }, [filtered, sortMode]);

  const selected = selectedId ? items.find((item) => item.id === selectedId) ?? null : null;
  const [draftName, setDraftName] = useState('');
  const [draftDescription, setDraftDescription] = useState('');
  const [draftCode, setDraftCode] = useState('');
  const [draftCompilerType, setDraftCompilerType] = useState('');
  const [draftExample, setDraftExample] = useState('');

  useEffect(() => {
    if (selected) {
      setDraftName(selected.name);
      setDraftDescription(selected.description);
      setDraftCode(selected.code);
      setDraftCompilerType(selected.compilerType);
      setDraftExample(selected.example);
    } else {
      setDraftName('');
      setDraftDescription('');
      setDraftCode('');
      setDraftCompilerType('');
      setDraftExample('');
    }
  }, [
    selected?.id,
    selected?.name,
    selected?.description,
    selected?.code,
    selected?.compilerType,
    selected?.example
  ]);

  const isOptimizingDescription = Boolean(
    selectedId && optimizingDescriptionId === selectedId
  );
  const isOptimizingExample = Boolean(selectedId && optimizingExampleId === selectedId);
  const canOptimizeDescription = Boolean(draftCode.trim());
  const canOptimizeExample = Boolean(draftCode.trim() && draftCompilerType.trim());

  if (items.length === 0) {
    return (
      <div className="empty-state">
        <p>还没有 MCP 信息，请先新建。</p>
        <IconButton label="新建 MCP" kind="primary" onClick={onCreate} />
        <IconButton label="一键示例" onClick={onSeed} />
      </div>
    );
  }

  if (!selected) {
    return (
      <div className="mcp-history">
        <div className="mcp-history-header">
          <div className="mcp-history-title">MCP 列表</div>
          <IconButton label="新建 MCP" kind="primary" onClick={onCreate} />
        </div>
        <div className="mcp-filters">
          <label>
            <span>编译器类型</span>
            <select
              className="select"
              value={compilerFilter}
              onChange={(event) => setCompilerFilter(event.target.value)}
            >
              <option value="all">全部</option>
              {compilerOptions.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>排序</span>
            <select
              className="select"
              value={sortMode}
              onChange={(event) => setSortMode(event.target.value as typeof sortMode)}
            >
              <option value="updated_desc">更新时间（最新优先）</option>
              <option value="updated_asc">更新时间（最早优先）</option>
              <option value="compiler_asc">编译器类型 A-Z</option>
              <option value="compiler_desc">编译器类型 Z-A</option>
            </select>
          </label>
        </div>
        <div className="mcp-list">
          {sorted.map((item) => (
            <button
              key={item.id}
              type="button"
              className="mcp-item"
              onClick={() => onSelect(item.id)}
            >
              <div className="mcp-name">{item.name || '未命名 MCP'}</div>
            </button>
          ))}
          {sorted.length === 0 ? <div className="empty-state">没有匹配项。</div> : null}
        </div>
      </div>
    );
  }

  return (
    <div className="mcp-detail">
      <div className="mcp-detail-header sticky-header">
        <div>
          <div className="mcp-detail-title">MCP 详情</div>
          <div className="mcp-detail-meta">
            更新时间 {new Date(selected.updatedAt).toLocaleString()}
          </div>
        </div>
        <div className="mcp-detail-actions">
          <IconButton
            label="保存"
            kind="primary"
            onClick={() =>
              onSave(selected.id, {
                name: draftName,
                description: draftDescription,
                code: draftCode,
                compilerType: draftCompilerType,
                example: draftExample
              })
            }
            disabled={!draftName.trim() || !draftCompilerType.trim()}
          />
          <IconButton label="删除" onClick={() => onDelete(selected.id)} />
          <IconButton label="返回列表" onClick={() => onSelect(null)} />
        </div>
      </div>

      <div className="mcp-form">
        <div className="field">
          <span>名称</span>
          <div className="inline-copy-wrap">
            <input
              className="input is-inline-action"
              value={draftName}
              onChange={(event) => setDraftName(event.target.value)}
              placeholder="请输入名称"
            />
            <button
              type="button"
              className="inline-copy-button"
              title="复制名称"
              aria-label="复制名称"
              onClick={() => onCopy(draftName, '名称')}
              disabled={!draftName.trim()}
            >
              ⧉
            </button>
          </div>
        </div>
        <div className="field">
          <span>编译器类型</span>
          <div className="inline-copy-wrap">
            <input
              className="input is-inline-action"
              value={draftCompilerType}
              onChange={(event) => setDraftCompilerType(event.target.value)}
              placeholder="例如：vscode / cursor / windsurf / codex"
            />
            <button
              type="button"
              className="inline-copy-button"
              title="复制编译器类型"
              aria-label="复制编译器类型"
              onClick={() => onCopy(draftCompilerType, '编译器类型')}
              disabled={!draftCompilerType.trim()}
            >
              ⧉
            </button>
          </div>
          <div className="mcp-hint">用于生成对应编译器的 MCP 规范格式</div>
        </div>
        <div className="field">
          <div className="field-header">
            <span>代码</span>
            <div className="field-actions">
              <IconButton
                label="插入代码"
                small
                onClick={() => onInsert(draftCode, '代码')}
                disabled={!draftCode.trim()}
              />
            </div>
          </div>
          <div className="textarea-wrap">
            <textarea
              className="textarea is-inline-action"
              rows={8}
              value={draftCode}
              onChange={(event) => setDraftCode(event.target.value)}
              placeholder="粘贴 MCP 格式代码"
            />
            <button
              type="button"
              className="textarea-copy-button"
              title="复制代码"
              aria-label="复制代码"
              onClick={() => onCopy(draftCode, '代码')}
              disabled={!draftCode.trim()}
            >
              ⧉
            </button>
          </div>
        </div>
        <div className="field">
          <div className="field-header">
            <span>功能描述</span>
            <div className="field-actions">
              <IconButton
                label={isOptimizingDescription ? '生成中...' : '生成描述'}
                small
                onClick={() =>
                  onOptimizeDescription(selected.id, {
                    name: draftName,
                    code: draftCode,
                    compilerType: draftCompilerType
                  })
                }
                disabled={isOptimizingDescription || !canOptimizeDescription}
              />
            </div>
          </div>
          <div className="textarea-wrap">
            <textarea
              className="textarea is-inline-action"
              rows={5}
              value={draftDescription}
              onChange={(event) => setDraftDescription(event.target.value)}
              placeholder="描述 MCP 功能"
            />
            <button
              type="button"
              className="textarea-copy-button"
              title="复制功能描述"
              aria-label="复制功能描述"
              onClick={() => onCopy(draftDescription, '功能描述')}
              disabled={!draftDescription.trim()}
            >
              ⧉
            </button>
          </div>
        </div>
        <div className="field">
          <div className="field-header">
            <span>示例</span>
            <div className="field-actions">
              <IconButton
                label={isOptimizingExample ? '生成中...' : '生成示例'}
                small
                onClick={() =>
                  onOptimizeExample(selected.id, {
                    name: draftName,
                    description: draftDescription,
                    code: draftCode,
                    compilerType: draftCompilerType
                  })
                }
                disabled={isOptimizingExample || !canOptimizeExample}
              />
              <IconButton
                label="插入示例"
                small
                onClick={() => onInsert(draftExample, '示例')}
                disabled={!draftExample.trim()}
              />
            </div>
          </div>
          <div className="textarea-wrap">
            <textarea
              className="textarea is-inline-action"
              rows={6}
              value={draftExample}
              onChange={(event) => setDraftExample(event.target.value)}
              placeholder="示例代码"
            />
            <button
              type="button"
              className="textarea-copy-button"
              title="复制示例"
              aria-label="复制示例"
              onClick={() => onCopy(draftExample, '示例')}
              disabled={!draftExample.trim()}
            >
              ⧉
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default McpLibrary;
