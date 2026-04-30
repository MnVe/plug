import React, { useEffect, useMemo, useState } from 'react';
import IconButton from '../common/IconButton';

export type SpecialInfoItem = {
  id: string;
  name: string;
  details: string;
  info1: string;
  info2: string;
  info3: string;
  detailsHistory?: Array<{
    id: string;
    details: string;
    updatedAt: string;
  }>;
  createdAt: string;
  updatedAt: string;
};

type SpecialInfoProps = {
  items: SpecialInfoItem[];
  selectedId: string | null;
  filterText: string;
  optimizingId: string | null;
  onSelect: (id: string | null) => void;
  onCreate: () => void;
  onSeed: () => void;
  onSave: (
    id: string,
    payload: {
      name: string;
      details: string;
      info1: string;
      info2: string;
      info3: string;
    }
  ) => void;
  onDelete: (id: string) => void;
  onOptimize: (id: string, details: string, info1: string, info2: string, info3: string) => void;
  onCopyContent: (content: string, label: string) => void;
  onRestoreDetails: (id: string, historyId: string) => void;
  onDeleteHistory: (id: string, historyId: string) => void;
};

const SpecialInfo = ({
  items,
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
  onRestoreDetails,
  onDeleteHistory
}: SpecialInfoProps) => {
  const normalizedFilter = filterText.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!normalizedFilter) {
      return items;
    }
    return items.filter((item) => item.name.toLowerCase().includes(normalizedFilter));
  }, [items, normalizedFilter]);

  const selected = selectedId ? items.find((item) => item.id === selectedId) ?? null : null;
  const [draftName, setDraftName] = useState('');
  const [draftDetails, setDraftDetails] = useState('');
  const [draftInfo1, setDraftInfo1] = useState('');
  const [draftInfo2, setDraftInfo2] = useState('');
  const [draftInfo3, setDraftInfo3] = useState('');
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null);

  useEffect(() => {
    if (selected) {
      setDraftName(selected.name);
      setDraftDetails(selected.details);
      setDraftInfo1(selected.info1);
      setDraftInfo2(selected.info2);
      setDraftInfo3(selected.info3);
    } else {
      setDraftName('');
      setDraftDetails('');
      setDraftInfo1('');
      setDraftInfo2('');
      setDraftInfo3('');
    }
  }, [selected?.id, selected?.name, selected?.details, selected?.info1, selected?.info2, selected?.info3]);

  useEffect(() => {
    setExpandedHistoryId(null);
  }, [selected?.id, selected?.updatedAt]);

  const isOptimizing = Boolean(selectedId && optimizingId === selectedId);
  const canOptimize = Boolean(draftDetails.trim() && draftInfo3.trim());
  const historyItems = selected?.detailsHistory ?? [];
  const hasHistory = historyItems.length > 0;

  if (items.length === 0) {
    return (
      <div className="empty-state">
        <p>还没有其他信息，请先新建。</p>
        <IconButton label="新建其他信息" kind="primary" onClick={onCreate} />
        <IconButton label="一键示例" onClick={onSeed} />
      </div>
    );
  }

  if (!selected) {
    return (
      <div className="special-history">
        <div className="special-history-header">
          <div className="special-history-title">全部其他信息</div>
          <IconButton label="新建其他信息" kind="primary" onClick={onCreate} />
        </div>
        <div className="special-list">
          {filtered.map((item) => (
            <button
              key={item.id}
              type="button"
              className="special-item"
              onClick={() => onSelect(item.id)}
            >
              <div className="special-name">{item.name || '未命名其他信息'}</div>
            </button>
          ))}
          {filtered.length === 0 ? <div className="empty-state">没有匹配项。</div> : null}
        </div>
      </div>
    );
  }

  return (
    <div className="special-detail">
      <div className="special-detail-header sticky-header">
        <div>
          <div className="special-detail-title">其他信息详情</div>
          <div className="special-detail-meta">更新时间 {new Date(selected.updatedAt).toLocaleString()}</div>
        </div>
        <div className="special-detail-actions">
          <IconButton label="返回列表" onClick={() => onSelect(null)} />
        </div>
      </div>

      <div className="special-form">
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
              onClick={() => onCopyContent(draftName, '名称')}
              disabled={!draftName.trim()}
            >
              ⧉
            </button>
          </div>
        </div>
        <div className="field">
          <span>详细信息</span>
          <div className="inline-copy-wrap">
            <textarea
              className="textarea is-inline-action"
              rows={6}
              value={draftDetails}
              onChange={(event) => setDraftDetails(event.target.value)}
              placeholder="请输入详细信息"
            />
            <button
              type="button"
              className="inline-copy-button"
              title="复制详细信息"
              aria-label="复制详细信息"
              onClick={() => onCopyContent(draftDetails, '详细信息')}
              disabled={!draftDetails.trim()}
            >
              ⧉
            </button>
          </div>
        </div>
        <div className="field">
          <span>信息1</span>
          <div className="inline-copy-wrap">
            <input
              className="input is-inline-action"
              value={draftInfo1}
              onChange={(event) => setDraftInfo1(event.target.value)}
              placeholder="请输入信息1"
            />
            <button
              type="button"
              className="inline-copy-button"
              title="复制信息1"
              aria-label="复制信息1"
              onClick={() => onCopyContent(draftInfo1, '信息1')}
              disabled={!draftInfo1.trim()}
            >
              ⧉
            </button>
          </div>
        </div>
        <div className="field">
          <span>信息2</span>
          <div className="inline-copy-wrap">
            <input
              className="input is-inline-action"
              value={draftInfo2}
              onChange={(event) => setDraftInfo2(event.target.value)}
              placeholder="请输入信息2"
            />
            <button
              type="button"
              className="inline-copy-button"
              title="复制信息2"
              aria-label="复制信息2"
              onClick={() => onCopyContent(draftInfo2, '信息2')}
              disabled={!draftInfo2.trim()}
            >
              ⧉
            </button>
          </div>
        </div>
        <div className="field">
          <span>信息3（优化要求）</span>
          <div className="inline-copy-wrap">
            <input
              className="input is-inline-action"
              value={draftInfo3}
              onChange={(event) => setDraftInfo3(event.target.value)}
              placeholder="请输入信息3"
            />
            <button
              type="button"
              className="inline-copy-button"
              title="复制信息3"
              aria-label="复制信息3"
              onClick={() => onCopyContent(draftInfo3, '信息3')}
              disabled={!draftInfo3.trim()}
            >
              ⧉
            </button>
          </div>
        </div>
      </div>

      <div className="toolbar">
        <IconButton
          label="保存"
          kind="primary"
          onClick={() =>
            onSave(selected.id, {
              name: draftName,
              details: draftDetails,
              info1: draftInfo1,
              info2: draftInfo2,
              info3: draftInfo3
            })
          }
          disabled={!draftName.trim()}
        />
        <IconButton
          label={isOptimizing ? '优化中...' : '优化详细信息'}
          onClick={() =>
            onOptimize(selected.id, draftDetails, draftInfo1, draftInfo2, draftInfo3)
          }
          disabled={isOptimizing || !canOptimize}
        />
        <IconButton label="删除" onClick={() => onDelete(selected.id)} />
      </div>

      <div className="detail-history-versions">
        <div className="detail-history-versions-header">
          <div className="detail-history-versions-title">详细信息历史版本</div>
          <div className="prompt-meta">共 {historyItems.length} 条</div>
        </div>
        {hasHistory ? (
          <div className="detail-history-versions-list">
            {historyItems.map((entry) => {
              const isExpanded = expandedHistoryId === entry.id;
              const preview = entry.details.replace(/\s+/g, ' ').slice(0, 80);
              return (
                <div key={entry.id} className="detail-history-version">
                  <div className="detail-history-version-main">
                    <div className="detail-history-version-title">
                      版本 · {new Date(entry.updatedAt).toLocaleString()}
                    </div>
                    <div className="prompt-preview">{preview || '（空内容）'}</div>
                  </div>
                  <div className="detail-history-version-actions">
                    <IconButton
                      label="恢复此版本"
                      onClick={() => onRestoreDetails(selected.id, entry.id)}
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
                        className="textarea detail-history-version-textarea is-inline-action"
                        rows={6}
                        value={entry.details}
                        readOnly
                      />
                      <button
                        type="button"
                        className="textarea-copy-button"
                        title="复制历史详细信息"
                        aria-label="复制历史详细信息"
                        onClick={() => onCopyContent(entry.details, '历史详细信息')}
                        disabled={!entry.details.trim()}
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
  );
};

export default SpecialInfo;
