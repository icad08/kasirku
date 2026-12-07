import { useMemo, useState } from 'react';
import {
  CreditCard,
  Minus,
  Plus,
  RefreshCw,
  Search,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import {
  CATEGORY_FILTERS,
  type CartItem,
  type CategoryFilter,
  type Product,
  type Transaction,
} from '../types/api';
import { calculateTax, formatRupiah } from '../utils/format';
import { ProductImage } from '../components/ProductImage';
import { StockBadge } from '../components/StockBadge';
import { PaymentModal } from '../components/PaymentModal';

interface PosPageProps {
  products: Product[];
  isLoading: boolean;
  error: string | null;
  cart: CartItem[];
  onAddToCart: (product: Product) => void;
  onUpdateCartQty: (productId: number, nextQty: number) => void;
  onRemoveFromCart: (productId: number) => void;
  onClearCart: () => void;
  onRefreshProducts: () => Promise<void>;
  onTransactionSuccess: (transaction: Transaction) => void;
}

const CATEGORY_PILL_COLOR: Record<string, string> = {
  Kopi: 'bg-amber-950/80 text-amber-100',
  'Non-Kopi': 'bg-emerald-900/80 text-emerald-100',
  Makanan: 'bg-orange-900/80 text-orange-100',
};

export function PosPage({
  products,
  isLoading,
  error,
  cart,
  onAddToCart,
  onUpdateCartQty,
  onRemoveFromCart,
  onClearCart,
  onRefreshProducts,
  onTransactionSuccess,
}: PosPageProps) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('Semua');
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);

  const cartQtyById = useMemo(() => {
    const map = new Map<number, number>();
    for (const item of cart) {
      map.set(item.product.id, item.quantity);
    }
    return map;
  }, [cart]);

  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryFilter, number> = {
      Semua: products.length,
      Kopi: 0,
      'Non-Kopi': 0,
      Makanan: 0,
    };
    for (const p of products) {
      counts[p.category] = (counts[p.category] ?? 0) + 1;
    }
    return counts;
  }, [products]);

  const filteredProducts = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCategory = selectedCategory === 'Semua' || p.category === selectedCategory;
      const matchesSearch = !keyword || p.name.toLowerCase().includes(keyword);
      return matchesCategory && matchesSearch;
    });
  }, [products, search, selectedCategory]);

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [cart]
  );
  const tax = calculateTax(subtotal);
  const total = subtotal + tax;
  const totalItemsInCart = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const handlePaymentSuccess = (transaction: Transaction) => {
    setIsPaymentOpen(false);
    onTransactionSuccess(transaction);
  };

  return (
    <div className="no-print max-w-[1440px] mx-auto px-4 sm:px-6 py-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Catalog */}
        <section className="lg:col-span-8 space-y-4">
          {/* Search & Category Filter Bar */}
          <div className="bg-white rounded-2xl border border-stone-200/90 shadow-xs p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search
                  size={18}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari menu kopi, non-kopi, atau makanan..."
                  aria-label="Cari produk"
                  className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:border-amber-600 focus:outline-none text-sm text-stone-900 placeholder:text-stone-400 transition-colors"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
                    aria-label="Hapus pencarian"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => void onRefreshProducts()}
                disabled={isLoading}
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
                title="Muat ulang daftar produk"
              >
                <RefreshCw size={15} className={isLoading ? 'animate-spin' : ''} />
                <span className="sm:hidden lg:inline">Muat Ulang</span>
              </button>
            </div>

            {/* Category Tabs */}
            <div className="flex flex-wrap gap-2">
              {CATEGORY_FILTERS.map((cat) => {
                const isActive = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#2C1A12] text-white shadow-xs'
                        : 'bg-stone-100 text-stone-600 hover:bg-stone-200 hover:text-stone-900'
                    }`}
                  >
                    <span>{cat}</span>
                    <span
                      className={`text-xs px-1.5 py-0.5 rounded-full tabular-nums ${
                        isActive ? 'bg-amber-600 text-white' : 'bg-white text-stone-600'
                      }`}
                    >
                      {categoryCounts[cat]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Error State */}
          {error && (
            <div className="rounded-2xl bg-red-50 border border-red-200 p-4 flex items-center justify-between gap-4 text-sm text-red-800">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => void onRefreshProducts()}
                className="px-3 py-1.5 rounded-lg bg-red-600 text-white font-semibold text-xs hover:bg-red-700 cursor-pointer shrink-0"
              >
                Coba Lagi
              </button>
            </div>
          )}

          {/* Product Grid */}
          {isLoading && products.length === 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-2xl border border-stone-200 overflow-hidden animate-pulse"
                >
                  <div className="h-36 bg-stone-200" />
                  <div className="p-4 space-y-2.5">
                    <div className="h-4 bg-stone-200 rounded w-3/4" />
                    <div className="h-4 bg-stone-200 rounded w-1/2" />
                    <div className="h-9 bg-stone-200 rounded-xl w-full mt-3" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center space-y-2">
              <p className="text-base font-bold text-stone-800">Produk tidak ditemukan</p>
              <p className="text-sm text-stone-500">
                Coba ubah kata kunci pencarian atau pilih kategori lain.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredProducts.map((product) => {
                const inCartQty = cartQtyById.get(product.id) ?? 0;
                const isOutOfStock = product.stock <= 0;
                const isMaxReached = inCartQty >= product.stock;

                return (
                  <article
                    key={product.id}
                    className={`group bg-white rounded-2xl border transition-all overflow-hidden flex flex-col ${
                      inCartQty > 0
                        ? 'border-amber-500 ring-1 ring-amber-500/30 shadow-sm'
                        : 'border-stone-200/90 hover:border-amber-300 hover:shadow-md'
                    } ${isOutOfStock ? 'opacity-70' : ''}`}
                  >
                    {/* Image area */}
                    <div className="relative">
                      <ProductImage
                        src={product.image_url}
                        alt={product.name}
                        category={product.category}
                        className="w-full h-36"
                        iconSize={40}
                      />

                      {/* Category pill */}
                      <span
                        className={`absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold backdrop-blur-xs ${
                          CATEGORY_PILL_COLOR[product.category] ?? 'bg-stone-800/80 text-white'
                        }`}
                      >
                        {product.category}
                      </span>

                      {/* Stock badge */}
                      <div className="absolute top-2.5 right-2.5">
                        <StockBadge stock={product.stock} />
                      </div>

                      {/* In-cart quantity badge */}
                      {inCartQty > 0 && (
                        <span className="absolute bottom-2.5 right-2.5 bg-amber-600 text-white text-xs font-extrabold px-2.5 py-1 rounded-full shadow-md tabular-nums">
                          {inCartQty} di keranjang
                        </span>
                      )}
                    </div>

                    {/* Details */}
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div>
                        <h3 className="font-bold text-stone-900 text-[15px] leading-snug line-clamp-2">
                          {product.name}
                        </h3>
                        <p className="mt-1 text-base font-extrabold text-amber-800 tabular-nums">
                          {formatRupiah(product.price)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onAddToCart(product)}
                        disabled={isOutOfStock || isMaxReached}
                        className={`w-full py-2.5 px-3 rounded-xl font-bold text-sm transition-colors flex items-center justify-center gap-1.5 ${
                          isOutOfStock
                            ? 'bg-stone-100 text-stone-400 cursor-not-allowed'
                            : isMaxReached
                              ? 'bg-amber-100 text-amber-800 cursor-not-allowed'
                              : 'bg-[#2C1A12] hover:bg-amber-700 text-white cursor-pointer'
                        }`}
                      >
                        {isOutOfStock ? (
                          <span>Stok Habis</span>
                        ) : isMaxReached ? (
                          <span>Maksimal Stok ({product.stock})</span>
                        ) : (
                          <>
                            <Plus size={16} strokeWidth={2.5} />
                            <span>Tambah</span>
                          </>
                        )}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* RIGHT COLUMN: Shopping Cart */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20">
          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden flex flex-col max-h-[calc(100vh-6.5rem)]">
            {/* Cart Header */}
            <div className="px-5 py-4 border-b border-stone-200 bg-[#FAF7F2] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-100 text-amber-800">
                  <ShoppingCart size={18} />
                </div>
                <div>
                  <h2 className="font-extrabold text-stone-900 text-base leading-tight">
                    Keranjang
                  </h2>
                  <p className="text-xs text-stone-500 tabular-nums">
                    {totalItemsInCart} item dipilih
                  </p>
                </div>
              </div>

              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={onClearCart}
                  className="text-xs font-semibold text-red-600 hover:text-red-700 hover:bg-red-50 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                >
                  Kosongkan
                </button>
              )}
            </div>

            {/* Cart Items List */}
            <div className="flex-1 overflow-y-auto divide-y divide-stone-100 px-5">
              {cart.length === 0 ? (
                <div className="py-14 text-center space-y-2">
                  <div className="mx-auto w-12 h-12 rounded-2xl bg-stone-100 text-stone-400 flex items-center justify-center">
                    <ShoppingCart size={22} />
                  </div>
                  <p className="text-sm font-bold text-stone-700">Keranjang masih kosong</p>
                  <p className="text-xs text-stone-500 max-w-[220px] mx-auto">
                    Pilih menu di sebelah kiri untuk mulai membuat pesanan pelanggan.
                  </p>
                </div>
              ) : (
                cart.map((item) => {
                  const lineTotal = item.product.price * item.quantity;
                  const canIncrement = item.quantity < item.product.stock;

                  return (
                    <div key={item.product.id} className="py-3.5 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-bold text-sm text-stone-900 leading-snug">
                            {item.product.name}
                          </p>
                          <p className="text-xs text-stone-500 tabular-nums mt-0.5">
                            {formatRupiah(item.product.price)} &times; {item.quantity}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveFromCart(item.product.id)}
                          className="p-1 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer shrink-0"
                          aria-label={`Hapus ${item.product.name} dari keranjang`}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>

                      <div className="flex items-center justify-between">
                        {/* Qty stepper */}
                        <div className="inline-flex items-center rounded-xl border border-stone-200 bg-stone-50">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateCartQty(item.product.id, item.quantity - 1)
                            }
                            className="p-1.5 text-stone-700 hover:bg-stone-200 rounded-l-xl transition-colors cursor-pointer"
                            aria-label={`Kurangi jumlah ${item.product.name}`}
                          >
                            <Minus size={14} />
                          </button>
                          <span className="w-9 text-center text-sm font-bold text-stone-900 tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateCartQty(item.product.id, item.quantity + 1)
                            }
                            disabled={!canIncrement}
                            className="p-1.5 text-stone-700 hover:bg-stone-200 rounded-r-xl transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                            aria-label={`Tambah jumlah ${item.product.name}`}
                          >
                            <Plus size={14} />
                          </button>
                        </div>

                        <span className="text-sm font-extrabold text-stone-900 tabular-nums">
                          {formatRupiah(lineTotal)}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Cart Summary Footer */}
            <div className="p-5 bg-[#FAF7F2] border-t border-stone-200 space-y-3">
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-stone-600">
                  <span>Subtotal</span>
                  <span className="font-semibold tabular-nums">{formatRupiah(subtotal)}</span>
                </div>
                <div className="flex justify-between text-stone-600">
                  <span>PPN 10%</span>
                  <span className="font-semibold tabular-nums">{formatRupiah(tax)}</span>
                </div>
                <div className="pt-2 border-t border-stone-200 flex justify-between items-baseline">
                  <span className="font-bold text-stone-900">Total Akhir</span>
                  <span className="text-xl font-extrabold text-amber-800 tabular-nums">
                    {formatRupiah(total)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsPaymentOpen(true)}
                disabled={cart.length === 0}
                className="w-full py-3.5 px-4 rounded-xl bg-amber-700 hover:bg-amber-800 text-white font-extrabold text-base shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <CreditCard size={19} />
                <span>Bayar {cart.length > 0 ? `• ${formatRupiah(total)}` : ''}</span>
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* Payment Modal */}
      <PaymentModal
        isOpen={isPaymentOpen}
        items={cart}
        subtotal={subtotal}
        tax={tax}
        total={total}
        onClose={() => setIsPaymentOpen(false)}
        onSuccess={handlePaymentSuccess}
      />
    </div>
  );
}
