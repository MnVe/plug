import React, { useEffect, useState } from 'react';

type DrawerProps = {
  title: string;
  badge?: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  forceOpen?: boolean;
  muted?: boolean;
  actions?: React.ReactNode;
};

const Drawer = ({
  title,
  badge,
  children,
  defaultOpen = false,
  forceOpen,
  muted = false,
  actions
}: DrawerProps) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  useEffect(() => {
    if (typeof forceOpen === 'boolean') {
      setIsOpen(forceOpen);
    }
  }, [forceOpen]);

  return (
    <section className={`drawer ${muted ? 'is-muted' : ''}`}>
      <button
        className="drawer-header"
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
      >
        <div className="drawer-title">
          <span className="drawer-title-text">{title}</span>
          {badge ? <span className="drawer-badge">{badge}</span> : null}
        </div>
        <div className="drawer-actions">
          {actions}
          <span className="drawer-chevron">{isOpen ? '-' : '+'}</span>
        </div>
      </button>
      <div className={`drawer-body ${isOpen ? 'is-open' : ''}`}>{children}</div>
    </section>
  );
};

export default Drawer;
