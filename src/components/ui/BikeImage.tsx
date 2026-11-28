"use client";

import { useState } from "react";
import { Bike } from "lucide-react";

interface BikeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
}

export function BikeImage({ src, alt, className = "h-36 w-full object-contain" }: BikeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-[#78716c]"
        aria-label={alt}
      >
        <Bike className="h-10 w-10 opacity-60" strokeWidth={1.6} />
        <span className="text-[11px] font-semibold opacity-70">{alt}</span>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
