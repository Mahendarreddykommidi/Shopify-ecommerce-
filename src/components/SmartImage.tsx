import { useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { safeUrl } from '../data/themesAndDemo';

interface SmartImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function SmartImage({ src, alt, className = '', fallbackLabel }: SmartImageProps) {
  const [failed, setFailed] = useState(false);
  const resolved = safeUrl(src);

  if (!resolved || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#EFEFED] to-[#E2E4E8] text-[#5C6470] select-none ${className}`}
      >
        <ImageIcon className="w-6 h-6 opacity-50 mb-1.5" strokeWidth={1.5} />
        {fallbackLabel && (
          <span className="text-xs font-medium px-3 text-center truncate max-w-full opacity-75">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
