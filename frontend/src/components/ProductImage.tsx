import { useEffect, useState } from 'react';
import { Coffee, CupSoda, UtensilsCrossed } from 'lucide-react';
import type { ProductCategory } from '../types/api';

interface ProductImageProps {
  src?: string;
  alt: string;
  category: ProductCategory;
  className?: string;
  iconSize?: number;
}

const CATEGORY_STYLES: Record<
  ProductCategory,
  { bg: string; iconColor: string; Icon: typeof Coffee }
> = {
  Kopi: {
    bg: 'bg-gradient-to-br from-amber-100 via-orange-50 to-stone-200',
    iconColor: 'text-amber-900/70',
    Icon: Coffee,
  },
  'Non-Kopi': {
    bg: 'bg-gradient-to-br from-emerald-100 via-teal-50 to-stone-100',
    iconColor: 'text-emerald-800/70',
    Icon: CupSoda,
  },
  Makanan: {
    bg: 'bg-gradient-to-br from-orange-100 via-amber-50 to-yellow-100',
    iconColor: 'text-orange-800/70',
    Icon: UtensilsCrossed,
  },
};

export function ProductImage({
  src,
  alt,
  category,
  className = 'w-full h-36',
  iconSize = 36,
}: ProductImageProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const trimmedSrc = src?.trim() ?? '';
  const style = CATEGORY_STYLES[category] ?? CATEGORY_STYLES.Kopi;
  const FallbackIcon = style.Icon;

  if (!trimmedSrc || hasError) {
    return (
      <div
        className={`${className} ${style.bg} flex items-center justify-center overflow-hidden select-none`}
        aria-label={alt}
      >
        <FallbackIcon size={iconSize} className={style.iconColor} strokeWidth={1.75} />
      </div>
    );
  }

  return (
    <div className={`${className} ${style.bg} flex items-center justify-center overflow-hidden`}>
      <img
        src={trimmedSrc}
        alt={alt}
        loading="lazy"
        onError={() => setHasError(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
}
