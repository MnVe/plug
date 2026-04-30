import React, { useMemo, useState } from 'react';
import IconButton from '../common/IconButton';

export type PlanItem = {
  id: string;
  text: string;
  details: string;
  done: boolean;
  createdAt: string;
  priority: number;
};

type PlanDraft = {
  text: string;
  details: string;
  priority: number;
};

type PlanDashboardProps = {
  daily: PlanItem[];
  weekly: PlanItem[];
  onAdd: (listType: 'daily' | 'weekly', plan: PlanDraft) => void;
  onToggle: (listType: 'daily' | 'weekly', id: string, done: boolean) => void;
  onDelete: (listType: 'daily' | 'weekly', id: string) => void;
  onCopyContent: (content: string, label: string) => void;
  onSeed: (listType: 'daily' | 'weekly') => void;
};

type SortMode = 'time_desc' | 'time_asc' | 'priority_high' | 'priority_low';

const PlanDashboard = ({
  daily,
  weekly,
  onAdd,
  onToggle,
  onDelete,
  onCopyContent,
  onSeed
}: PlanDashboardProps) => {
  const [activeTab, setActiveTab] = useState<'daily' | 'weekly'>('daily');
  const [draftTitle, setDraftTitle] = useState('');
  const [draftDetails, setDraftDetails] = useState('');
  const [draftPriority, setDraftPriority] = useState(3);
  const [sortMode, setSortMode] = useState<SortMode>('time_desc');

  const items = activeTab === 'daily' ? daily : weekly;
  const sortedItems = useMemo(() => {
    const next = [...items];
    return next.sort((a, b) => {
      if (sortMode.startsWith('time')) {
        const aTime = new Date(a.createdAt).getTime();
        const bTime = new Date(b.createdAt).getTime();
        const safeATime = Number.isNaN(aTime) ? 0 : aTime;
        const safeBTime = Number.isNaN(bTime) ? 0 : bTime;
        return sortMode === 'time_asc'
          ? safeATime - safeBTime
          : safeBTime - safeATime;
      }
      const diff = a.priority - b.priority;
      return sortMode === 'priority_high' ? diff : -diff;
    });
  }, [items, sortMode]);

  const submitPlan = () => {
    if (!draftTitle.trim()) {
      return;
    }
    onAdd(activeTab, {
      text: draftTitle.trim(),
      details: draftDetails.trim(),
      priority: draftPriority
    });
    setDraftTitle('');
    setDraftDetails('');
    setDraftPriority(3);
  };

  const formatDate = (value: string) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '未知时间' : date.toLocaleString();
  };

  return (
    <div className="plan-dashboard">
      <div className="plan-toolbar">
        <div className="tab-row">
          <button
            className={`tab ${activeTab === 'daily' ? 'is-active' : ''}`}
            type="button"
            onClick={() => setActiveTab('daily')}
          >
            每日
          </button>
          <button
            className={`tab ${activeTab === 'weekly' ? 'is-active' : ''}`}
            type="button"
            onClick={() => setActiveTab('weekly')}
          >
            每周
          </button>
        </div>
        <div className="plan-sort">
          <span>排序</span>
          <select
            className="select"
            value={sortMode}
            onChange={(event) => setSortMode(event.target.value as SortMode)}
          >
            <option value="time_desc">按时间（最新）</option>
            <option value="time_asc">按时间（最早）</option>
            <option value="priority_high">按优先级（高→低）</option>
            <option value="priority_low">按优先级（低→高）</option>
          </select>
        </div>
      </div>

      <div className="plan-input">
        <div className="plan-input-row">
          <div className="inline-copy-wrap is-grow">
            <input
              className="input is-inline-action"
              value={draftTitle}
              onChange={(event) => setDraftTitle(event.target.value)}
              placeholder="计划标题"
              onKeyDown={(event) => {
                if (event.key === 'Enter' && draftTitle.trim()) {
                  submitPlan();
                }
              }}
            />
            <button
              type="button"
              className="inline-copy-button"
              title="复制计划标题"
              aria-label="复制计划标题"
              onClick={() => onCopyContent(draftTitle, '计划标题')}
              disabled={!draftTitle.trim()}
            >
              ⧉
            </button>
          </div>
          <select
            className="select plan-priority-select"
            value={draftPriority}
            onChange={(event) => setDraftPriority(Number(event.target.value))}
          >
            <option value={1}>优先级 1</option>
            <option value={2}>优先级 2</option>
            <option value={3}>优先级 3</option>
            <option value={4}>优先级 4</option>
            <option value={5}>优先级 5</option>
          </select>
          <IconButton label="新增" kind="primary" small onClick={submitPlan} />
        </div>
        <div className="textarea-wrap">
          <textarea
            className="textarea is-inline-action"
            rows={3}
            value={draftDetails}
            onChange={(event) => setDraftDetails(event.target.value)}
            placeholder="任务详情（可选）"
          />
          <button
            type="button"
            className="textarea-copy-button"
            title="复制任务详情"
            aria-label="复制任务详情"
            onClick={() => onCopyContent(draftDetails, '任务详情')}
            disabled={!draftDetails.trim()}
          >
            ⧉
          </button>
        </div>
      </div>

      {sortedItems.length === 0 ? (
        <div className="empty-state">
          <p>暂无任务。</p>
          <IconButton label="一键示例" onClick={() => onSeed(activeTab)} />
        </div>
      ) : (
        <ul className="plan-list">
          {sortedItems.map((item) => (
            <li key={item.id} className={`plan-item ${item.done ? 'is-done' : ''}`}>
              <div className="plan-item-main">
                <div className="plan-title-row">
                  <input
                    type="checkbox"
                    checked={item.done}
                    onChange={(event) => onToggle(activeTab, item.id, event.target.checked)}
                  />
                  <span className="plan-title">{item.text}</span>
                  <span className={`plan-priority is-p${item.priority}`}>
                    {item.priority}
                  </span>
                </div>
                {item.details ? (
                  <div className="plan-details">{item.details}</div>
                ) : (
                  <div className="plan-details is-empty">暂无详情</div>
                )}
                <div className="plan-meta">
                  <span>创建于 {formatDate(item.createdAt)}</span>
                </div>
              </div>
              <div className="plan-item-actions">
                <IconButton
                  label="删除"
                  small
                  onClick={() => onDelete(activeTab, item.id)}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default PlanDashboard;
