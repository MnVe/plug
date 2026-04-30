import React from 'react';

type TopBarProps = {
  sections: Array<{ id: string; label: string; badge?: string }>;
  activeSectionId: string | null;
  onSectionChange: (id: string) => void;
};

const TopBar = ({
  sections,
  activeSectionId,
  onSectionChange
}: TopBarProps) => {
  return (
    <header className="topbar">
      <nav className="topbar-nav" aria-label="功能入口">
        {sections.map((section) => {
          const isActive = activeSectionId === section.id;
          return (
            <button
              key={section.id}
              type="button"
              className={`nav-button ${isActive ? 'is-active' : ''}`}
              onClick={() => onSectionChange(section.id)}
              aria-pressed={isActive}
            >
              <span>{section.label}</span>
              {section.badge ? (
                <span className="nav-badge">{section.badge}</span>
              ) : null}
            </button>
          );
        })}
      </nav>
    </header>
  );
};

export default TopBar;
