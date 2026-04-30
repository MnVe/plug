import React, { useEffect, useMemo, useState } from 'react';
import IconButton from '../common/IconButton';

export type ServiceItem = {
  id: string;
  name: string;
  meta: string;
  configured: boolean;
};

export type ApiKeyItem = {
  id: string;
  name: string;
  website: string;
  apiKey: string;
  category: string;
  createdAt: string;
  updatedAt: string;
};

type ServicesProps = {
  services: ServiceItem[];
  apiKeys: ApiKeyItem[];
  selectedApiKeyId: string | null;
  onSelectApiKey: (id: string | null) => void;
  onCreateApiKey: () => void;
  onSeedApiKey: () => void;
  onSaveApiKey: (
    id: string,
    payload: { name: string; website: string; apiKey: string; category: string }
  ) => void;
  onDeleteApiKey: (id: string) => void;
  onCopyContent: (content: string, label: string) => void;
};

const DEFAULT_CATEGORY = '未分类';
const CATEGORY_OPTIONS = ['大模型', '设计', '数据', '其他', '未分类'];

const normalizeCategory = (value: string | undefined) => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : DEFAULT_CATEGORY;
};

const Services = ({
  services,
  apiKeys,
  selectedApiKeyId,
  onSelectApiKey,
  onCreateApiKey,
  onSeedApiKey,
  onSaveApiKey,
  onDeleteApiKey,
  onCopyContent
}: ServicesProps) => {
  const selected = selectedApiKeyId
    ? apiKeys.find((item) => item.id === selectedApiKeyId) ?? null
    : null;
  const [draftName, setDraftName] = useState('');
  const [draftWebsite, setDraftWebsite] = useState('');
  const [draftApiKey, setDraftApiKey] = useState('');
  const [draftCategory, setDraftCategory] = useState(DEFAULT_CATEGORY);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortMode, setSortMode] = useState<'updated_desc' | 'updated_asc'>('updated_desc');
  const categorySuggestions = useMemo(() => {
    const set = new Set(CATEGORY_OPTIONS);
    apiKeys.forEach((item) => set.add(normalizeCategory(item.category)));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'zh-CN'));
  }, [apiKeys]);
  const categoryOptions = useMemo(() => {
    const set = new Set<string>();
    apiKeys.forEach((item) => set.add(normalizeCategory(item.category)));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'zh-CN'));
  }, [apiKeys]);

  useEffect(() => {
    if (selected) {
      setDraftName(selected.name);
      setDraftWebsite(selected.website);
      setDraftApiKey(selected.apiKey);
      setDraftCategory(normalizeCategory(selected.category));
    } else {
      setDraftName('');
      setDraftWebsite('');
      setDraftApiKey('');
      setDraftCategory(DEFAULT_CATEGORY);
    }
  }, [selected?.id, selected?.name, selected?.website, selected?.apiKey, selected?.category]);

  useEffect(() => {
    if (categoryFilter !== 'all' && !categoryOptions.includes(categoryFilter)) {
      setCategoryFilter('all');
    }
  }, [categoryFilter, categoryOptions]);

  const filteredApiKeys = useMemo(() => {
    return apiKeys.filter((item) => {
      if (categoryFilter === 'all') {
        return true;
      }
      return normalizeCategory(item.category) === categoryFilter;
    });
  }, [apiKeys, categoryFilter]);

  const sortedApiKeys = useMemo(() => {
    const list = [...filteredApiKeys];
    return list.sort((a, b) => {
      const aTime = new Date(a.updatedAt).getTime();
      const bTime = new Date(b.updatedAt).getTime();
      const delta = (Number.isNaN(aTime) ? 0 : aTime) - (Number.isNaN(bTime) ? 0 : bTime);
      return sortMode === 'updated_asc' ? delta : -delta;
    });
  }, [filteredApiKeys, sortMode]);

  return (
    <div className="services">
      <div className="service-summary">
        {services.map((service) => {
          const status = service.configured ? 'ready' : 'missing';
          return (
            <div key={service.id} className="service-item">
              <div className="service-main">
                <div className="service-title">
                  <span className={`status-dot is-${status}`} />
                  <span>{service.name}</span>
                </div>
                <div className="service-meta">
                  <span className="chip">{service.meta}</span>
                  <span className="chip is-muted">
                    {status === 'ready' ? '已配置' : '未配置'}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="api-key-section">
        {apiKeys.length === 0 ? (
          <div className="empty-state">
            <p>还没有 API 密钥信息，请先新建。</p>
            <IconButton label="新建密钥" kind="primary" onClick={onCreateApiKey} />
            <IconButton label="一键示例" onClick={onSeedApiKey} />
          </div>
        ) : selected ? (
          <div className="api-key-detail">
            <div className="api-key-detail-header sticky-header">
              <div>
                <div className="api-key-detail-title">API 密钥详情</div>
                <div className="api-key-detail-meta">
                  更新时间 {new Date(selected.updatedAt).toLocaleString()}
                </div>
              </div>
              <div className="api-key-detail-actions">
                <button
                  type="button"
                  className="icon-button is-primary"
                  onClick={() =>
                    onSaveApiKey(selected.id, {
                      name: draftName,
                      website: draftWebsite,
                      apiKey: draftApiKey,
                      category: normalizeCategory(draftCategory)
                    })
                  }
                  disabled={!draftName.trim()}
                >
                  保存
                </button>
                <button type="button" className="icon-button" onClick={() => onDeleteApiKey(selected.id)}>
                  删除
                </button>
                <button type="button" className="icon-button" onClick={() => onSelectApiKey(null)}>
                  返回列表
                </button>
              </div>
            </div>
            <div className="api-key-form">
              <div className="field">
                <span>名称</span>
                <div className="inline-copy-wrap">
                  <input
                    className="input is-inline-action"
                    value={draftName}
                    onChange={(event) => setDraftName(event.target.value)}
                    placeholder="例如：讯飞星火 / Figma API"
                  />
                  <button
                    type="button"
                    className="inline-copy-button"
                    title="复制名称"
                    aria-label="复制名称"
                    onClick={() => onCopyContent(draftName, '名称')}
                    disabled={!draftName.trim()}
                  >
                    ?
                  </button>
                </div>
              </div>
              <div className="field">
                <span>API 网站</span>
                <div className="inline-copy-wrap">
                  <input
                    className="input is-inline-action"
                    value={draftWebsite}
                    onChange={(event) => setDraftWebsite(event.target.value)}
                    placeholder="https://api.example.com"
                  />
                  <button
                    type="button"
                    className="inline-copy-button"
                    title="复制 API 网站"
                    aria-label="复制 API 网站"
                    onClick={() => onCopyContent(draftWebsite, 'API 网站')}
                    disabled={!draftWebsite.trim()}
                  >
                    ?
                  </button>
                </div>
              </div>
              <div className="field">
                <span>API 密钥</span>
                <div className="inline-copy-wrap">
                  <input
                    className="input is-inline-action"
                    type="password"
                    value={draftApiKey}
                    onChange={(event) => setDraftApiKey(event.target.value)}
                    placeholder="请输入密钥"
                  />
                  <button
                    type="button"
                    className="inline-copy-button"
                    title="复制 API 密钥"
                    aria-label="复制 API 密钥"
                    onClick={() => onCopyContent(draftApiKey, 'API 密钥')}
                    disabled={!draftApiKey.trim()}
                  >
                    ?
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
                    placeholder="例如：大模型 / 设计"
                    list="api-key-category-options"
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
                <datalist id="api-key-category-options">
                  {categorySuggestions.map((category) => (
                    <option key={category} value={category} />
                  ))}
                </datalist>
              </div>
            </div>
          </div>
        ) : (
          <div className="api-key-history">
            <div className="api-key-history-header">
              <div className="api-key-history-title">API 密钥管理</div>
              <button type="button" className="icon-button is-primary" onClick={onCreateApiKey}>
                新建密钥
              </button>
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
            <div className="api-key-list">
              {sortedApiKeys.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="api-key-item"
                  onClick={() => onSelectApiKey(item.id)}
                >
                  <div className="api-key-item-title">{item.name || '未命名密钥'}</div>
                  <div className="api-key-item-meta">
                    <span className="chip">{normalizeCategory(item.category)}</span>
                    {item.website ? <span className="chip is-muted">{item.website}</span> : null}
                  </div>
                </button>
              ))}
              {sortedApiKeys.length === 0 ? (
                <div className="empty-state">没有匹配项。</div>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Services;
