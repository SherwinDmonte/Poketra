import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

const FALLBACK_SPRITE = `data:image/svg+xml,${encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#16253d"/>
        <stop offset="1" stop-color="#090f1c"/>
      </linearGradient>
      <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#23e6ff"/>
        <stop offset="1" stop-color="#8b5cf6"/>
      </linearGradient>
    </defs>
    <circle cx="80" cy="80" r="68" fill="url(#bg)" stroke="#263957" stroke-width="4"/>
    <path d="M17 76h126" stroke="url(#ring)" stroke-width="8"/>
    <path d="M24 74a58 58 0 0 1 112 0M136 86a58 58 0 0 1-112 0" fill="none" stroke="#dcecff" stroke-opacity=".16" stroke-width="10"/>
    <circle cx="80" cy="80" r="23" fill="#0b1423" stroke="url(#ring)" stroke-width="7"/>
    <circle cx="80" cy="80" r="9" fill="#dffaff"/>
    <path d="m119 31 3 9 9 3-9 3-3 9-3-9-9-3 9-3 3-9Z" fill="#f8bf4b"/>
  </svg>
`)}`;

const MotionImage = motion.img;

export default function PokemonImage({
  src,
  alt = '',
  animated = false,
  onError,
  decoding = 'async',
  ...props
}) {
  const [failed, setFailed] = useState(!src);

  useEffect(() => {
    setFailed(!src);
  }, [src]);

  const ImageComponent = animated ? MotionImage : 'img';

  return (
    <ImageComponent
      {...props}
      src={failed ? FALLBACK_SPRITE : src}
      alt={alt}
      decoding={decoding}
      onError={(event) => {
        if (!failed) setFailed(true);
        onError?.(event);
      }}
      data-pokemon-image-fallback={failed ? 'true' : undefined}
    />
  );
}
