import React from 'react';
import {useAgencySettings} from '../../context/AgencySettingsContext';

export const BrandStamp: React.FC<{className?: string}> = ({className = ''}) => {
  const {settings} = useAgencySettings();

  if (settings.stampDataUrl) {
    return (
      <img
        src={settings.stampDataUrl}
        alt={`ختم ${settings.name}`}
        referrerPolicy="no-referrer"
        className={`w-28 h-28 object-contain opacity-90 ${className}`}
      />
    );
  }

  return (
    <div
      className={`w-28 h-28 rounded-full border-2 border-dashed flex flex-col items-center justify-center text-center p-2 select-none ${className}`}
      style={{
        borderColor: 'var(--brand-accent)',
        color: 'var(--brand-primary)',
      }}
    >
      <div className="w-full h-full rounded-full border flex flex-col items-center justify-center px-1.5" style={{borderColor: 'var(--brand-accent)'}}>
        <span className="text-[9px] font-bold leading-tight truncate max-w-full">
          {settings.name}
        </span>
        <span
          className="text-[8px] font-medium my-1 px-1 border-y"
          style={{borderColor: 'var(--brand-accent)', color: 'var(--brand-accent)'}}
        >
          ختم رسمي معتمد
        </span>
        <span className="text-[8px] font-mono-num text-[var(--brand-muted)]">
          CR {settings.commercialReg}
        </span>
      </div>
    </div>
  );
};
