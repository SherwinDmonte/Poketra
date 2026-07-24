import { Link } from 'react-router-dom';

const LOGO_VARIANTS = {
  compact: {
    src: '/assets/poketra-logo-mark.png',
    width: 256,
    height: 256,
    frame:
      'h-11 w-11 overflow-hidden rounded-2xl border border-cyan/20 bg-[#040812] shadow-[0_0_26px_rgba(35,230,255,.12)]',
    image: 'brand-logo-mark h-full w-full object-cover',
  },
  nav: {
    src: '/assets/poketra-logo-wide.png',
    width: 600,
    height: 228,
    frame: 'w-[10.5rem] max-w-full',
    image: 'brand-logo-wide h-auto w-full',
  },
  standard: {
    src: '/assets/poketra-logo-wide.png',
    width: 600,
    height: 228,
    frame: 'w-44 max-w-full sm:w-52',
    image: 'brand-logo-wide h-auto w-full',
  },
  hero: {
    src: '/assets/poketra-logo-primary.png',
    width: 720,
    height: 447,
    frame: 'w-60 max-w-[80vw] sm:w-72',
    image: 'brand-logo-primary h-auto w-full',
  },
};

export default function GameLogo({
  compact = false,
  to = '/dashboard',
  variant = 'standard',
  className = '',
  priority = false,
  decorative = false,
  onClick,
}) {
  const selectedVariant = compact ? 'compact' : variant;
  const asset = LOGO_VARIANTS[selectedVariant] || LOGO_VARIANTS.standard;
  const isLink = Boolean(to);

  const artwork = (
    <span className={`brand-logo-frame relative inline-flex shrink-0 ${asset.frame}`}>
      <span
        className="pointer-events-none absolute inset-[18%] rounded-full bg-cyan/10 blur-xl"
        aria-hidden="true"
      />
      <img
        src={asset.src}
        width={asset.width}
        height={asset.height}
        alt={isLink || decorative ? '' : 'Poketra'}
        className={`brand-logo-art relative block select-none ${asset.image}`}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={priority ? 'high' : 'auto'}
        draggable="false"
      />
    </span>
  );

  const rootClassName = `brand-logo-link inline-flex w-fit max-w-full items-center ${className}`;

  if (!isLink) {
    return (
      <span className={rootClassName} aria-hidden={decorative || undefined}>
        {artwork}
      </span>
    );
  }

  return (
    <Link to={to} className={rootClassName} aria-label="Poketra home" onClick={onClick}>
      {artwork}
    </Link>
  );
}
