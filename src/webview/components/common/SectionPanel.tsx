import React from 'react';

type SectionPanelProps = {
  title: string;
  badge?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
};

const SectionPanel = ({ title, badge, actions, children }: SectionPanelProps) => {
  return (
    <section className="section-panel">
      <div className="section-panel-header">
        <div className="section-panel-title">
          <span className="section-panel-title-text">{title}</span>
          {badge ? <span className="section-panel-badge">{badge}</span> : null}
        </div>
        <div className="section-panel-actions">{actions}</div>
      </div>
      <div className="section-panel-body">{children}</div>
    </section>
  );
};

export default SectionPanel;
