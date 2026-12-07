interface StockBadgeProps {
  stock: number;
  size?: 'sm' | 'md';
}

export function StockBadge({ stock, size = 'sm' }: StockBadgeProps) {
  const sizeClass =
    size === 'sm' ? 'px-2 py-0.5 text-xs font-semibold' : 'px-2.5 py-1 text-xs font-semibold';

  if (stock <= 0) {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full bg-red-100 text-red-700 border border-red-200 ${sizeClass}`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
        Habis
      </span>
    );
  }

  if (stock <= 5) {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-800 border border-amber-200 ${sizeClass}`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
        Sisa {stock}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 ${sizeClass}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
      Stok {stock}
    </span>
  );
}
