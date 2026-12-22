import React, {useState} from 'react';
import {Building2} from 'lucide-react';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className="w-full h-full flex flex-col items-center justify-center gap-2 text-[var(--brand-muted)] px-4 text-center"
        style={{
          background:
            'linear-gradient(135deg, var(--brand-surface-muted) 0%, #eae5d9 100%)',
        }}
      >
        <Building2 className="w-8 h-8 opacity-50" style={{color: 'var(--brand-accent)'}} />
        <span className="text-xs font-medium line-clamp-1">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
