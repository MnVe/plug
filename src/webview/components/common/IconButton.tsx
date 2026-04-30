import React from 'react';

type IconButtonProps = {
  label: string;
  onClick?: () => void;
  kind?: 'primary' | 'ghost';
  small?: boolean;
  disabled?: boolean;
};

const IconButton = ({
  label,
  onClick,
  kind = 'ghost',
  small = false,
  disabled = false
}: IconButtonProps) => {
  const classes = [
    'icon-button',
    kind === 'primary' ? 'is-primary' : 'is-ghost',
    small ? 'is-small' : '',
    disabled ? 'is-disabled' : ''
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button className={classes} type="button" onClick={onClick} disabled={disabled}>
      {label}
    </button>
  );
};

export default IconButton;
