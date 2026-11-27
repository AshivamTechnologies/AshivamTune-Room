import { Disc3 } from 'lucide-react';
import { useState } from 'react';

interface ArtworkImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
}

export function ArtworkImage({ src, alt, className = '' }: ArtworkImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-[#E6F8F7] via-[#F7FAFA] to-[#FCEFF7] text-[#16807B] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Disc3 className="w-8 h-8" strokeWidth={1.5} />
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
}
