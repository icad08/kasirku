import { useMemo, useState } from 'react';
import {
  Check,
  Edit3,
  Loader2,
  Package,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { ApiError, deleteProduct, updateProductStock } from '../api/client';
import {
  CATEGORY_FILTERS,
  type CategoryFilter,
  type Product,
} from '../types/api';
import { formatRupiah } from '../utils/format';
import { ProductImage } from '../components/ProductImage';
import { StockBadge } from '../components/StockBadge';
import { ProductFormModal } from '../components/ProductFormModal';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface ProductsPageProps {
  products: Product[];
  isLoading: boolean;
  onProductsChanged: () => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

const CATEGORY_BADGE: Record<string, string> = {
  Kopi: 'bg-amber-100 text-amber-900 border-amber-200',
  'Non-Kopi': 'bg-emerald-100 text-emerald-900 border-emerald-200',
  Makanan: 'bg-orange-100 text-orange-900 border-orange-200',
};

export function ProductsPage({
  products,
  isLoading,
  onProductsChanged,
  onNotify,
}: ProductsPageProps) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('Semua');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [busyStockIds, setBusyStockIds] = useState<Set<number>>(new Set());
  const [editingStockId, setEditingStockId] = useState<number | null>(null);
  const [inlineStockValue, setInlineStockValue] = useState<string>('');

  const filteredProducts = useMemo(() => {
    const kw = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCat = selectedCategory === 'Semua' || p.category === selectedCategory;
      const matchesSearch = !kw || p.name.toLowerCase().includes(kw);
      return matchesCat && matchesSearch;
    });
  }, [products, search, selectedCategory]);

  const stats = useMemo(() => {
    const outOfStock = products.filter((p) => p.stock === 0).length;
    const lowStock = products.filter((p) => p.stock > 0 && p.stock <= 5).length;
    return {
      total: products.length,
      lowStock,
      outOfStock,
    };
  }, [products]);

  const setStockBusy = (id: number, busy: boolean) => {
    setBusyStockIds((prev) => {
      const next = new Set(prev);
      if (busy) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  const handleStockDelta = async (product: Product, delta: number) => {
    if (delta < 0 && product.stock + delta < 0) return;
    setStockBusy(product.id, true);
    try {
      const updated = await updateProductStock(product.id, { delta });
      await onProductsChanged();
      onNotify(
        'success',
        `Stok ${updated.name} diperbarui menjadi ${updated.stock}.`
      );
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Gagal memperbarui stok.';
      onNotify('error', msg);
    } finally {
      setStockBusy(product.id, false);
    }
  };

  const handleStartInlineStock = (product: Product) => {
    setEditingStockId(product.id);
    setInlineStockValue(String(product.stock));
  };

  const handleSaveInlineStock = async (product: Product) => {
    const parsed = Number(inlineStockValue);
    if (!Number.isInteger(parsed) || parsed < 0) {
      onNotify('error', 'Stok harus berupa angka bulat minimal 0.');
      return;
    }
    setStockBusy(product.id, true);
    try {
      const updated = await updateProductStock(product.id, { stock: parsed });
      setEditingStockId(null);
      await onProductsChanged();
      onNotify('success', `Stok ${updated.name} diset ke ${updated.stock}.`);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Gagal memperbarui stok.';
      onNotify('error', msg);
    } finally {
      setStockBusy(product.id, false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingProduct) return;
    setIsDeleting(true);
    try {
      await deleteProduct(deletingProduct.id);
      const deletedName = deletingProduct.name;
      setDeletingProduct(null);
      await onProductsChanged();
      onNotify('success', `Produk "${deletedName}" berhasil dihapus.`);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Gagal menghapus produk.';
      onNotify('error', msg);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSavedProduct = async (saved: Product, isEdit: boolean) => {
    setIsFormOpen(false);
    setEditingProduct(null);
    await onProductsChanged();
    onNotify(
      'success',
      isEdit
        ? `Produk "${saved.name}" berhasil diperbarui.`
        : `Produk "${saved.name}" berhasil ditambahkan.`
    );
  };

  return (
    <div className="no-print max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-stone-900 tracking-tight">
            Manajemen Produk
          </h1>
          <p className="text-sm text-stone-500 mt-0.5">
            Kelola katalog menu, harga, dan ketersediaan stok secara langsung.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingProduct(null);
            setIsFormOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-700 hover:bg-amber-800 text-white font-bold text-sm shadow-sm transition-colors cursor-pointer"
        >
          <Plus size={18} />
          <span>Tambah Produk</span>
        </button>
      </div>

      {/* Quick Summary Pills */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl border border-stone-200 p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-stone-500">Total Produk</p>
            <p className="text-2xl font-extrabold text-stone-900 tabular-nums mt-0.5">
              {stats.total}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-stone-100 text-stone-600 hidden sm:flex">
            <Package size={20} />
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-amber-200 p-4">
          <p className="text-xs font-semibold text-amber-700">Stok Menipis (&le;5)</p>
          <p className="text-2xl font-extrabold text-amber-800 tabular-nums mt-0.5">
            {stats.lowStock}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-red-200 p-4">
          <p className="text-xs font-semibold text-red-600">Stok Habis</p>
          <p className="text-2xl font-extrabold text-red-700 tabular-nums mt-0.5">
            {stats.outOfStock}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-xs p-4 flex flex-col md:flex-row gap-3 md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search
            size={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama produk..."
            className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:border-amber-600 focus:outline-none text-sm"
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

        <div className="flex flex-wrap gap-1.5">
          {CATEGORY_FILTERS.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#2C1A12] text-white'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FAF7F2] border-b border-stone-200 text-xs font-bold uppercase tracking-wider text-stone-500">
                <th className="py-3.5 px-5">Produk</th>
                <th className="py-3.5 px-4">Kategori</th>
                <th className="py-3.5 px-4">Harga</th>
                <th className="py-3.5 px-4">Stok &amp; Update Cepat</th>
                <th className="py-3.5 px-5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-sm">
              {isLoading && products.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-stone-500">
                    Memuat data produk...
                  </td>
                </tr>
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-stone-500">
                    Tidak ada produk yang cocok dengan filter saat ini.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => {
                  const isBusy = busyStockIds.has(product.id);
                  const isInlineEditing = editingStockId === product.id;

                  return (
                    <tr
                      key={product.id}
                      className="hover:bg-stone-50/70 transition-colors"
                    >
                      {/* Product Info */}
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3.5">
                          <ProductImage
                            src={product.image_url}
                            alt={product.name}
                            category={product.category}
                            className="w-12 h-12 rounded-xl shrink-0 border border-stone-200"
                            iconSize={22}
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-stone-900 truncate">{product.name}</p>
                            <p className="text-xs text-stone-400">ID #{product.id}</p>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold border ${
                            CATEGORY_BADGE[product.category] ??
                            'bg-stone-100 text-stone-700 border-stone-200'
                          }`}
                        >
                          {product.category}
                        </span>
                      </td>

                      {/* Price */}
                      <td className="py-3.5 px-4 font-bold text-stone-900 tabular-nums whitespace-nowrap">
                        {formatRupiah(product.price)}
                      </td>

                      {/* Stock & Quick Controls */}
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <StockBadge stock={product.stock} size="md" />

                          {isInlineEditing ? (
                            <div className="inline-flex items-center gap-1">
                              <input
                                type="number"
                                min={0}
                                value={inlineStockValue}
                                onChange={(e) => setInlineStockValue(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    void handleSaveInlineStock(product);
                                  } else if (e.key === 'Escape') {
                                    setEditingStockId(null);
                                  }
                                }}
                                aria-label={`Edit stok ${product.name}`}
                                className="w-16 px-2 py-1 rounded-lg border border-amber-500 text-xs font-bold tabular-nums focus:outline-none"
                                autoFocus
                              />
                              <button
                                type="button"
                                onClick={() => void handleSaveInlineStock(product)}
                                disabled={isBusy}
                                className="p-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer disabled:opacity-50"
                                title="Simpan stok"
                              >
                                <Check size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingStockId(null)}
                                className="p-1 rounded-lg bg-stone-200 text-stone-700 hover:bg-stone-300 cursor-pointer"
                                title="Batal"
                              >
                                <X size={14} />
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => void handleStockDelta(product, -1)}
                                disabled={isBusy || product.stock <= 0}
                                className="px-2 py-1 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 text-xs font-bold text-stone-700 tabular-nums transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                title="Kurangi 1 stok"
                              >
                                -1
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleStockDelta(product, 1)}
                                disabled={isBusy}
                                className="px-2 py-1 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 text-xs font-bold text-stone-700 tabular-nums transition-colors cursor-pointer disabled:opacity-40"
                                title="Tambah 1 stok"
                              >
                                +1
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleStockDelta(product, 5)}
                                disabled={isBusy}
                                className="px-2 py-1 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-xs font-bold text-amber-900 tabular-nums transition-colors cursor-pointer disabled:opacity-40"
                                title="Tambah 5 stok"
                              >
                                +5
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStartInlineStock(product)}
                                disabled={isBusy}
                                className="px-2 py-1 rounded-lg text-xs font-semibold text-stone-500 hover:text-stone-900 hover:bg-stone-100 transition-colors cursor-pointer"
                                title="Set angka stok langsung"
                              >
                                Set
                              </button>
                              {isBusy && (
                                <Loader2 size={14} className="animate-spin text-amber-700 ml-1" />
                              )}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProduct(product);
                              setIsFormOpen(true);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 text-stone-700 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <Edit3 size={14} />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingProduct(product)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <Trash2 size={14} />
                            <span>Hapus</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      <ProductFormModal
        isOpen={isFormOpen}
        editingProduct={editingProduct}
        onClose={() => {
          setIsFormOpen(false);
          setEditingProduct(null);
        }}
        onSaved={(saved, isEdit) => void handleSavedProduct(saved, isEdit)}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deletingProduct)}
        title="Hapus Produk?"
        message={`Apakah Anda yakin ingin menghapus "${deletingProduct?.name ?? ''}"? Riwayat transaksi lama tetap tersimpan dengan aman.`}
        confirmLabel="Ya, Hapus"
        isLoading={isDeleting}
        onCancel={() => setDeletingProduct(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
