import React from 'react';

interface IconProps {
  name: 'calendar' | 'location';
  size?: number | string; // e.g. 24 or '1.5em'
  className?: string;
  color?: string;
}

const Icon: React.FC<IconProps> = ({ name, size = 24, className = '', color = '#888' }) => {
  if (name === 'calendar') {
    return (
      <span
        style={{
          display: 'inline-block',
          width: typeof size === 'number' ? size : '1.5em',
          height: typeof size === 'number' ? size : '1.5em',
          verticalAlign: 'middle',
        }}
        className={className}
        aria-hidden="true"
      >
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="4" fill="none"/>
          <path d="M16 2v4M8 2v4M3 10h18" />
          <path d="M9 16l2 2 4-4" />
        </svg>
      </span>
    );
  }
  if (name === 'location') {
    return (
      <span
        style={{
          display: 'inline-block',
          width: typeof size === 'number' ? size : '1.5em',
          height: typeof size === 'number' ? size : '1.5em',
          verticalAlign: 'middle',
        }}
        className={className}
        aria-hidden="true"
      >
        <svg width={size} height={size} viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M10 2C6.686 2 4 4.686 4 8c0 4.418 5.25 9.25 5.477 9.477a1 1 0 0 0 1.414 0C10.75 17.25 16 12.418 16 8c0-3.314-2.686-6-6-6zm0 8.5A2.5 2.5 0 1 1 10 5a2.5 2.5 0 0 1 0 5.5z" fill={color}/>
        </svg>
      </span>
    );
  }
  return null;
};

export default Icon;
