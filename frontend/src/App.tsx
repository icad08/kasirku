import { useCallback, useEffect, useMemo, useState } from 'react';
import { ApiError, getProducts } from './api/client';
import type { CartItem, Product, Transaction } from './types/api';
import { Navbar, type ActiveTab } from './components/Navbar';
import { ReceiptModal } from './components/ReceiptModal';
import { Toast, type ToastMessage } from './components/Toast';
import { PosPage } from './pages/PosPage';
import { ProductsPage } from './pages/ProductsPage';
import { ReportsPage } from './pages/ReportsPage';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('pos');
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [productsError, setProductsError] = useState<string | null>(null);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [receiptTransaction, setReceiptTransaction] = useState<Transaction | null>(null);
  const [reportsRefreshSignal, setReportsRefreshSignal] = useState(0);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ id: Date.now(), type, text });
  }, []);

  const fetchProducts = useCallback(async () => {
    setIsLoadingProducts(true);
    setProductsError(null);
    try {
      const data = await getProducts();
      setProducts(data);

      // Sync cart items against latest product stock & price
      setCart((prevCart) => {
        const productById = new Map(data.map((p) => [p.id, p]));
        const nextCart: CartItem[] = [];
        for (const item of prevCart) {
          const fresh = productById.get(item.product.id);
          if (!fresh || fresh.stock <= 0) continue;
          nextCart.push({
            product: fresh,
            quantity: Math.min(item.quantity, fresh.stock),
          });
        }
        return nextCart;
      });
    } catch (err) {
      setProductsError(
        err instanceof ApiError ? err.message : 'Gagal memuat daftar produk dari server.'
      );
    } finally {
      setIsLoadingProducts(false);
    }
  }, []);

  useEffect(() => {
    void fetchProducts();
  }, [fetchProducts]);

  const handleAddToCart = useCallback(
    (product: Product) => {
      if (product.stock <= 0) return;

      setCart((prev) => {
        const existing = prev.find((item) => item.product.id === product.id);
        if (existing) {
          if (existing.quantity >= product.stock) {
            return prev;
          }
          return prev.map((item) =>
            item.product.id === product.id
              ? { ...item, product, quantity: item.quantity + 1 }
              : item
          );
        }
        return [...prev, { product, quantity: 1 }];
      });
    },
    []
  );

  const handleUpdateCartQty = useCallback((productId: number, nextQty: number) => {
    setCart((prev) => {
      if (nextQty <= 0) {
        return prev.filter((item) => item.product.id !== productId);
      }
      return prev.map((item) => {
        if (item.product.id !== productId) return item;
        const clamped = Math.min(nextQty, item.product.stock);
        return { ...item, quantity: clamped };
      });
    });
  }, []);

  const handleRemoveFromCart = useCallback((productId: number) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  }, []);

  const handleClearCart = useCallback(() => {
    setCart([]);
  }, []);

  const handleTransactionSuccess = useCallback(
    (transaction: Transaction) => {
      setCart([]);
      setReceiptTransaction(transaction);
      setReportsRefreshSignal((n) => n + 1);
      void fetchProducts();
      notify('success', `Transaksi ${transaction.invoice_no} berhasil disimpan.`);
    },
    [fetchProducts, notify]
  );

  const cartItemCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2]">
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        cartCount={cartItemCount}
      />

      <main className="flex-1">
        {activeTab === 'pos' && (
          <PosPage
            products={products}
            isLoading={isLoadingProducts}
            error={productsError}
            cart={cart}
            onAddToCart={handleAddToCart}
            onUpdateCartQty={handleUpdateCartQty}
            onRemoveFromCart={handleRemoveFromCart}
            onClearCart={handleClearCart}
            onRefreshProducts={fetchProducts}
            onTransactionSuccess={handleTransactionSuccess}
          />
        )}

        {activeTab === 'products' && (
          <ProductsPage
            products={products}
            isLoading={isLoadingProducts}
            onProductsChanged={fetchProducts}
            onNotify={notify}
          />
        )}

        {activeTab === 'reports' && (
          <ReportsPage
            onOpenReceipt={setReceiptTransaction}
            refreshSignal={reportsRefreshSignal}
          />
        )}
      </main>

      <ReceiptModal
        transaction={receiptTransaction}
        onClose={() => setReceiptTransaction(null)}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
