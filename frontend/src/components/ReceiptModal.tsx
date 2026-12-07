import { CheckCircle2, Coffee, Printer, X } from 'lucide-react';
import type { Transaction } from '../types/api';
import { formatDateTime, formatRupiah } from '../utils/format';

interface ReceiptModalProps {
  transaction: Transaction | null;
  onClose: () => void;
}

export function ReceiptModal({ transaction, onClose }: ReceiptModalProps) {
  if (!transaction) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-modal-title"
    >
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Chrome Header (hidden on print) */}
        <div className="no-print px-5 py-3.5 bg-emerald-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={20} />
            <h2 id="receipt-modal-title" className="font-bold text-base">
              Struk Pembayaran
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-emerald-100 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
            aria-label="Tutup struk"
          >
            <X size={18} />
          </button>
        </div>

        {/* Printable Receipt Body */}
        <div className="overflow-y-auto p-6 bg-stone-50/50">
          <div
            id="receipt-print-area"
            className="bg-white rounded-xl border border-stone-200 p-5 font-mono text-xs text-stone-800 shadow-xs space-y-4"
          >
            {/* Brand Header */}
            <div className="text-center space-y-1 pb-3 border-b border-dashed border-stone-300">
              <div className="inline-flex items-center justify-center gap-1.5 text-[#2C1A12]">
                <Coffee size={18} className="no-print" />
                <span className="text-lg font-extrabold tracking-wide font-sans">KasirKu</span>
              </div>
              <p className="text-[11px] text-stone-500">Kedai Kopi &amp; Makanan</p>
              <p className="text-[11px] text-stone-500">Jl. Kopi Nusantara No. 12</p>
            </div>

            {/* Transaction Info */}
            <div className="space-y-1 text-[11px] pb-3 border-b border-dashed border-stone-300">
              <div className="flex justify-between gap-2">
                <span className="text-stone-500">No. Invoice</span>
                <span className="font-bold text-stone-900">{transaction.invoice_no}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-stone-500">Tanggal</span>
                <span className="text-stone-900">{formatDateTime(transaction.created_at)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-stone-500">Metode Bayar</span>
                <span className="font-bold text-stone-900">{transaction.payment_method}</span>
              </div>
            </div>

            {/* Items */}
            <div className="space-y-2.5 pb-3 border-b border-dashed border-stone-300">
              {transaction.items.map((item) => (
                <div key={item.id} className="space-y-0.5">
                  <div className="font-bold text-stone-900 text-xs">{item.product_name}</div>
                  <div className="flex justify-between text-[11px] text-stone-600 tabular-nums">
                    <span>
                      {item.quantity} x {formatRupiah(item.unit_price)}
                    </span>
                    <span className="font-semibold text-stone-900">
                      {formatRupiah(item.subtotal)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className="space-y-1.5 text-xs tabular-nums pb-3 border-b border-dashed border-stone-300">
              <div className="flex justify-between text-stone-600">
                <span>Subtotal</span>
                <span>{formatRupiah(transaction.subtotal_amount)}</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>PPN 10%</span>
                <span>{formatRupiah(transaction.tax_amount)}</span>
              </div>
              <div className="flex justify-between text-sm font-extrabold text-stone-950 pt-1.5 border-t border-stone-200">
                <span>TOTAL</span>
                <span>{formatRupiah(transaction.total_amount)}</span>
              </div>
              <div className="flex justify-between text-stone-700 pt-1">
                <span>Bayar ({transaction.payment_method})</span>
                <span>{formatRupiah(transaction.cash_received)}</span>
              </div>
              <div className="flex justify-between font-bold text-emerald-800">
                <span>Kembalian</span>
                <span>{formatRupiah(transaction.change_amount)}</span>
              </div>
            </div>

            {/* Footer */}
            <div className="text-center text-[11px] text-stone-500 space-y-0.5 pt-1">
              <p className="font-semibold text-stone-700">Terima kasih atas kunjungan Anda!</p>
              <p>Simpan struk ini sebagai bukti pembayaran.</p>
            </div>
          </div>
        </div>

        {/* Actions (hidden on print) */}
        <div className="no-print px-6 py-4 bg-white border-t border-stone-200 flex items-center gap-3">
          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 py-2.5 px-4 rounded-xl bg-[#2C1A12] hover:bg-[#3f261b] text-white font-bold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Printer size={17} />
            <span>Cetak Struk</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl border border-stone-300 text-stone-700 font-semibold text-sm hover:bg-stone-100 transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
