'use client';

import { useEffect, useRef, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { mediaUrl } from '@/lib/api';
import { cn } from '@/lib/utils';

/** Image with a graceful fallback when the file is missing or fails to load. */
export function Media({ src, alt, className, eager = false }: { src: string | null | undefined; alt: string; className?: string; eager?: boolean }) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  const url = mediaUrl(src);

  // Server-rendered images can fail before React hydrates, so onError never fires; check once mounted.
  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) setFailed(true);
  }, [url]);

  if (!url || failed) {
    return (
      <div role="img" aria-label={`${alt} (image unavailable)`} className={cn('flex items-center justify-center bg-gradient-to-br from-apex-midnight to-apex-charcoal text-apex-gold/60', className)}>
        <ImageOff className="h-8 w-8" aria-hidden />
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={ref} src={url} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setFailed(true)} className={className} />;
}
