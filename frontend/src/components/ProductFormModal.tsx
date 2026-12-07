import { useEffect, useState } from 'react';
import { AlertTriangle, Loader2, X } from 'lucide-react';
import { ApiError, createProduct, updateProduct } from '../api/client';
import { PRODUCT_CATEGORIES, type Product, type ProductCategory } from '../types/api';
import { ProductImage } from './ProductImage';

interface ProductFormModalProps {
  isOpen: boolean;
  editingProduct: Product | null;
  onClose: () => void;
  onSaved: (product: Product, isEdit: boolean) => void;
}

export function ProductFormModal({
  isOpen,
  editingProduct,
  onClose,
  onSaved,
}: ProductFormModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Kopi');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('10');
  const [imageUrl, setImageUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingProduct) {
      setName(editingProduct.name);
      setCategory(editingProduct.category);
      setPrice(String(editingProduct.price));
      setStock(String(editingProduct.stock));
      setImageUrl(editingProduct.image_url);
    } else {
      setName('');
      setCategory('Kopi');
      setPrice('');
      setStock('20');
      setImageUrl('');
    }
    setError(null);
    setIsSubmitting(false);
  }, [isOpen, editingProduct]);

  if (!isOpen) return null;

  const isEdit = Boolean(editingProduct);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const parsedPrice = Number(price);
    const parsedStock = Number(stock);

    if (!trimmedName) {
      setError('Nama produk wajib diisi.');
      return;
    }
    if (!Number.isInteger(parsedPrice) || parsedPrice < 0) {
      setError('Harga harus berupa angka bulat minimal 0.');
      return;
    }
    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      setError('Stok harus berupa angka bulat minimal 0.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        name: trimmedName,
        category,
        price: parsedPrice,
        stock: parsedStock,
        image_url: imageUrl.trim(),
      };
      const saved = editingProduct
        ? await updateProduct(editingProduct.id, payload)
        : await createProduct(payload);
      onSaved(saved, isEdit);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Gagal menyimpan produk.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-form-title"
    >
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[92vh]">
        <div className="px-6 py-4 bg-[#2C1A12] text-white flex items-center justify-between">
          <h2 id="product-form-title" className="text-lg font-bold">
            {isEdit ? 'Edit Produk' : 'Tambah Produk Baru'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 rounded-lg text-stone-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Tutup form produk"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
          {/* Live Image Preview */}
          <div className="flex items-center gap-4 p-3 rounded-xl bg-[#FAF7F2] border border-stone-200">
            <ProductImage
              src={imageUrl}
              alt={name || 'Preview Produk'}
              category={category}
              className="w-16 h-16 rounded-xl shrink-0 border border-stone-200"
              iconSize={26}
            />
            <div className="min-w-0">
              <p className="text-sm font-bold text-stone-900 truncate">
                {name.trim() || 'Nama Produk'}
              </p>
              <p className="text-xs text-stone-500">
                {category} &bull; Preview ikon/gambar menu
              </p>
            </div>
          </div>

          <div>
            <label
              htmlFor="product-name"
              className="block text-sm font-semibold text-stone-700 mb-1"
            >
              Nama Produk <span className="text-red-500">*</span>
            </label>
            <input
              id="product-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Kopi Susu Gula Aren"
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:border-amber-600 focus:outline-none text-sm text-stone-900"
            />
          </div>

          <div>
            <label
              htmlFor="product-category"
              className="block text-sm font-semibold text-stone-700 mb-1"
            >
              Kategori <span className="text-red-500">*</span>
            </label>
            <select
              id="product-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as ProductCategory)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:border-amber-600 focus:outline-none text-sm text-stone-900 bg-white"
            >
              {PRODUCT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="product-price"
                className="block text-sm font-semibold text-stone-700 mb-1"
              >
                Harga (Rp) <span className="text-red-500">*</span>
              </label>
              <input
                id="product-price"
                type="number"
                min={0}
                step={500}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="22000"
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:border-amber-600 focus:outline-none text-sm text-stone-900 tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="product-stock"
                className="block text-sm font-semibold text-stone-700 mb-1"
              >
                Stok <span className="text-red-500">*</span>
              </label>
              <input
                id="product-stock"
                type="number"
                min={0}
                step={1}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                placeholder="20"
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:border-amber-600 focus:outline-none text-sm text-stone-900 tabular-nums"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="product-image-url"
              className="block text-sm font-semibold text-stone-700 mb-1"
            >
              URL Gambar <span className="text-stone-400 font-normal">(Opsional)</span>
            </label>
            <input
              id="product-image-url"
              type="text"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="/images/kopi-susu-gula-aren.svg atau kosongkan"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:border-amber-600 focus:outline-none text-sm text-stone-900"
            />
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-800 flex items-start gap-2">
              <AlertTriangle size={16} className="shrink-0 mt-0.5 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-stone-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl border border-stone-300 text-stone-700 font-semibold text-sm hover:bg-stone-100 transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-amber-700 hover:bg-amber-800 text-white font-bold text-sm shadow-sm transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting && <Loader2 size={16} className="animate-spin" />}
              <span>{isEdit ? 'Simpan Perubahan' : 'Simpan Produk'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
