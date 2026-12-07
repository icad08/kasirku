import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Loader2,
  QrCode,
  X,
} from 'lucide-react';
import { ApiError, createTransaction } from '../api/client';
import type {
  CartItem,
  InsufficientStockDetail,
  PaymentMethod,
  Transaction,
} from '../types/api';
import { formatRupiah } from '../utils/format';

interface PaymentModalProps {
  isOpen: boolean;
  items: CartItem[];
  subtotal: number;
  tax: number;
  total: number;
  onClose: () => void;
  onSuccess: (transaction: Transaction) => void;
}

export function PaymentModal({
  isOpen,
  items,
  subtotal,
  tax,
  total,
  onClose,
  onSuccess,
}: PaymentModalProps) {
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Tunai');
  const [cashInput, setCashInput] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [stockErrors, setStockErrors] = useState<InsufficientStockDetail[]>([]);

  useEffect(() => {
    if (isOpen) {
      setPaymentMethod('Tunai');
      setCashInput('');
      setErrorMessage(null);
      setStockErrors([]);
      setIsSubmitting(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const cashReceived = cashInput === '' ? 0 : parseInt(cashInput.replace(/\D/g, ''), 10) || 0;
  const changeAmount = paymentMethod === 'QRIS' ? 0 : cashReceived - total;
  const isCashValid = paymentMethod === 'QRIS' || cashReceived >= total;
  const totalQty = items.reduce((acc, item) => acc + item.quantity, 0);

  const handleCashChange = (raw: string) => {
    const digitsOnly = raw.replace(/\D/g, '');
    setCashInput(digitsOnly);
    setErrorMessage(null);
  };

  const handleQuickNominal = (amount: number) => {
    setCashInput(String(amount));
    setErrorMessage(null);
  };

  const handleSubmit = async () => {
    if (!isCashValid || isSubmitting || items.length === 0) return;

    setIsSubmitting(true);
    setErrorMessage(null);
    setStockErrors([]);

    try {
      const transaction = await createTransaction({
        items: items.map((item) => ({
          product_id: item.product.id,
          quantity: item.quantity,
        })),
        payment_method: paymentMethod,
        cash_received: paymentMethod === 'Tunai' ? cashReceived : total,
      });
      onSuccess(transaction);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
        if (err.code === 'INSUFFICIENT_STOCK' && Array.isArray(err.details)) {
          setStockErrors(err.details as InsufficientStockDetail[]);
        }
      } else {
        setErrorMessage('Gagal memproses pembayaran. Silakan coba lagi.');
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
      aria-labelledby="payment-modal-title"
    >
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-[#2C1A12] text-white flex items-center justify-between">
          <div>
            <h2 id="payment-modal-title" className="text-lg font-bold">
              Pembayaran
            </h2>
            <p className="text-xs text-amber-200/80">
              {totalQty} item &bull; Pilih metode pembayaran
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 rounded-lg text-stone-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-50"
            aria-label="Tutup modal pembayaran"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Ringkasan Tagihan */}
          <div className="bg-[#FAF7F2] rounded-xl p-4 border border-stone-200 space-y-2">
            <div className="flex justify-between text-sm text-stone-600">
              <span>Subtotal ({totalQty} item)</span>
              <span className="tabular-nums font-medium">{formatRupiah(subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm text-stone-600">
              <span>PPN 10%</span>
              <span className="tabular-nums font-medium">{formatRupiah(tax)}</span>
            </div>
            <div className="pt-2 border-t border-stone-200 flex justify-between items-baseline">
              <span className="text-sm font-bold text-stone-900">Total Tagihan</span>
              <span className="text-2xl font-extrabold text-amber-800 tabular-nums">
                {formatRupiah(total)}
              </span>
            </div>
          </div>

          {/* Metode Pembayaran */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
              Metode Pembayaran
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setPaymentMethod('Tunai');
                  setErrorMessage(null);
                }}
                className={`flex items-center justify-center gap-2.5 py-3.5 px-4 rounded-xl border-2 font-bold text-sm transition-all cursor-pointer ${
                  paymentMethod === 'Tunai'
                    ? 'border-amber-600 bg-amber-50 text-amber-900 shadow-xs'
                    : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
                }`}
              >
                <Banknote size={20} />
                <span>Tunai</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPaymentMethod('QRIS');
                  setErrorMessage(null);
                }}
                className={`flex items-center justify-center gap-2.5 py-3.5 px-4 rounded-xl border-2 font-bold text-sm transition-all cursor-pointer ${
                  paymentMethod === 'QRIS'
                    ? 'border-amber-600 bg-amber-50 text-amber-900 shadow-xs'
                    : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
                }`}
              >
                <QrCode size={20} />
                <span>QRIS</span>
              </button>
            </div>
          </div>

          {/* Detail Tunai */}
          {paymentMethod === 'Tunai' ? (
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="cash-received-input"
                  className="block text-sm font-semibold text-stone-700 mb-1.5"
                >
                  Uang Diterima (Rp)
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-500 font-bold text-base">
                    Rp
                  </span>
                  <input
                    id="cash-received-input"
                    type="text"
                    inputMode="numeric"
                    value={cashInput ? Number(cashInput).toLocaleString('id-ID') : ''}
                    onChange={(e) => handleCashChange(e.target.value)}
                    placeholder="0"
                    autoFocus
                    className="w-full pl-12 pr-4 py-3 rounded-xl border-2 border-stone-300 focus:border-amber-600 focus:outline-none text-xl font-bold text-stone-900 tabular-nums transition-colors"
                  />
                </div>
              </div>

              {/* Quick Nominal Buttons */}
              <div>
                <p className="text-xs font-semibold text-stone-500 mb-2">Nominal Cepat</p>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuickNominal(total)}
                    className="py-2.5 px-3 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold text-xs sm:text-sm transition-colors cursor-pointer"
                  >
                    Uang Pas
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickNominal(50000)}
                    className="py-2.5 px-3 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-800 font-bold text-xs sm:text-sm tabular-nums transition-colors cursor-pointer"
                  >
                    Rp 50.000
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickNominal(100000)}
                    className="py-2.5 px-3 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-800 font-bold text-xs sm:text-sm tabular-nums transition-colors cursor-pointer"
                  >
                    Rp 100.000
                  </button>
                </div>
              </div>

              {/* Kembalian Box */}
              <div
                className={`rounded-xl p-4 border flex items-center justify-between ${
                  cashReceived === 0
                    ? 'bg-stone-50 border-stone-200 text-stone-600'
                    : changeAmount >= 0
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-red-50 border-red-200 text-red-800'
                }`}
              >
                <span className="text-sm font-semibold">
                  {cashReceived > 0 && changeAmount < 0 ? 'Kurang Bayar' : 'Kembalian'}
                </span>
                <span className="text-xl font-extrabold tabular-nums">
                  {cashReceived === 0
                    ? 'Rp 0'
                    : changeAmount >= 0
                      ? formatRupiah(changeAmount)
                      : formatRupiah(Math.abs(changeAmount))}
                </span>
              </div>
            </div>
          ) : (
            /* Detail QRIS */
            <div className="rounded-xl border border-stone-200 bg-[#FAF7F2] p-5 text-center space-y-3">
              <div className="inline-flex items-center justify-center p-4 bg-white rounded-2xl border border-stone-200 shadow-xs">
                <QrCode size={108} className="text-[#2C1A12]" strokeWidth={1.5} />
              </div>
              <div>
                <p className="text-sm font-bold text-stone-900">QRIS KasirKu Coffee &amp; Eatery</p>
                <p className="text-xs text-stone-500 mt-0.5">
                  Nominal dibayar tepat sesuai total tagihan (Kembalian Rp 0)
                </p>
              </div>
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                <CheckCircle2 size={14} />
                <span>Total QRIS: {formatRupiah(total)}</span>
              </div>
            </div>
          )}

          {/* Error Alert */}
          {errorMessage && (
            <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-800 space-y-1.5">
              <div className="flex items-start gap-2 font-semibold">
                <AlertTriangle size={17} className="shrink-0 mt-0.5 text-red-600" />
                <span>{errorMessage}</span>
              </div>
              {stockErrors.length > 0 && (
                <ul className="pl-6 list-disc text-xs text-red-700 space-y-0.5">
                  {stockErrors.map((detail) => (
                    <li key={detail.product_id}>
                      <strong>{detail.product_name}</strong>: diminta {detail.requested}, tersedia{' '}
                      {detail.available}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-stone-50 border-t border-stone-200 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2.5 rounded-xl border border-stone-300 text-stone-700 font-semibold text-sm hover:bg-stone-100 transition-colors cursor-pointer disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!isCashValid || isSubmitting}
            className="flex-1 sm:flex-none px-6 py-2.5 rounded-xl bg-amber-700 hover:bg-amber-800 text-white font-bold text-sm shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>Memproses...</span>
              </>
            ) : (
              <span>Konfirmasi &amp; Bayar</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
