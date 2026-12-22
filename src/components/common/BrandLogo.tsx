import React from 'react';
import {useAgencySettings} from '../../context/AgencySettingsContext';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: 'w-9 h-9',
  md: 'w-11 h-11',
  lg: 'w-14 h-14',
};

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  className = '',
}) => {
  const {settings} = useAgencySettings();

  if (settings.logoDataUrl) {
    return (
      <div
        className={`${SIZE_MAP[size]} shrink-0 overflow-hidden rounded-lg border border-[var(--brand-border)] bg-white flex items-center justify-center ${className}`}
      >
        <img
          src={settings.logoDataUrl}
          alt={settings.name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain p-1"
        />
      </div>
    );
  }

  return (
    <div
      className={`${SIZE_MAP[size]} shrink-0 rounded-lg flex items-center justify-center ${className}`}
      style={{
        backgroundColor: 'var(--brand-primary)',
        color: 'var(--brand-accent)',
      }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 40 40"
        fill="none"
        className="w-[68%] h-[68%]"
        xmlns="http://www.w3.org/2000/svg"
      >
        {settings.logoPreset === 'arch' && (
          <>
            <path
              d="M8 33V19C8 12.3726 13.3726 7 20 7C26.6274 7 32 12.3726 32 19V33"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M14 33V20C14 16.6863 16.6863 14 20 14C23.3137 14 26 16.6863 26 20V33"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeOpacity="0.85"
            />
            <line
              x1="5"
              y1="33"
              x2="35"
              y2="33"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </>
        )}
        {settings.logoPreset === 'diamond' && (
          <>
            <polygon
              points="20,5 35,20 20,35 5,20"
              stroke="currentColor"
              strokeWidth="2.1"
              fill="none"
            />
            <polygon
              points="20,11 29,20 20,29 11,20"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeOpacity="0.8"
              fill="none"
            />
          </>
        )}
        {settings.logoPreset === 'pillars' && (
          <>
            <line x1="8" y1="10" x2="32" y2="10" stroke="currentColor" strokeWidth="2.2" />
            <line x1="12" y1="10" x2="12" y2="30" stroke="currentColor" strokeWidth="2" />
            <line x1="20" y1="10" x2="20" y2="30" stroke="currentColor" strokeWidth="2" />
            <line x1="28" y1="10" x2="28" y2="30" stroke="currentColor" strokeWidth="2" />
            <line x1="6" y1="30" x2="34" y2="30" stroke="currentColor" strokeWidth="2.2" />
          </>
        )}
        {settings.logoPreset === 'key' && (
          <>
            <circle cx="20" cy="14" r="7" stroke="currentColor" strokeWidth="2.2" />
            <line x1="20" y1="21" x2="20" y2="34" stroke="currentColor" strokeWidth="2.2" />
            <line x1="20" y1="28" x2="26" y2="28" stroke="currentColor" strokeWidth="2.2" />
            <line x1="20" y1="32" x2="24" y2="32" stroke="currentColor" strokeWidth="2.2" />
          </>
        )}
      </svg>
    </div>
  );
};
