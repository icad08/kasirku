import { Fragment, useCallback, useEffect, useState } from 'react';
import {
  Award,
  Banknote,
  Calendar,
  ChevronDown,
  ChevronUp,
  Printer,
  QrCode,
  Receipt,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { ApiError, getReportSummary, getTransactions } from '../api/client';
import type { ReportSummary, Transaction } from '../types/api';
import { formatDateLong, formatDateTime, formatRupiah } from '../utils/format';

interface ReportsPageProps {
  onOpenReceipt: (transaction: Transaction) => void;
  refreshSignal: number;
}

export function ReportsPage({ onOpenReceipt, refreshSignal }: ReportsPageProps) {
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [totalTransactions, setTotalTransactions] = useState(0);
  const [expandedTxId, setExpandedTxId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const dateParam = selectedDate || undefined;
      const [summaryRes, txRes] = await Promise.all([
        getReportSummary(dateParam),
        getTransactions({ limit: 50, date: dateParam }),
      ]);
      setSummary(summaryRes);
      setTransactions(txRes.data);
      setTotalTransactions(txRes.total);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Gagal memuat data laporan dan transaksi.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    void loadData();
  }, [loadData, refreshSignal]);

  const tunaiTotal = summary?.payment_breakdown.Tunai.total ?? 0;
  const qrisTotal = summary?.payment_breakdown.QRIS.total ?? 0;
  const combinedPaymentTotal = tunaiTotal + qrisTotal;
  const tunaiPercent =
    combinedPaymentTotal > 0 ? Math.round((tunaiTotal / combinedPaymentTotal) * 100) : 0;
  const qrisPercent =
    combinedPaymentTotal > 0 ? Math.round((qrisTotal / combinedPaymentTotal) * 100) : 0;

  return (
    <div className="no-print max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header & Date Control */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-stone-900 tracking-tight">
            Riwayat &amp; Laporan Penjualan
          </h1>
          <p className="text-sm text-stone-500 mt-0.5">
            Ringkasan omzet harian, produk terlaris, dan daftar transaksi terbaru.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex items-center">
            <Calendar
              size={15}
              className="absolute left-3 text-stone-500 pointer-events-none"
            />
            <input
              type="date"
              value={selectedDate || summary?.date || ''}
              onChange={(e) => setSelectedDate(e.target.value)}
              aria-label="Filter tanggal laporan"
              className="pl-9 pr-3 py-2 rounded-xl border border-stone-200 bg-white text-sm font-semibold text-stone-800 focus:border-amber-600 focus:outline-none"
            />
          </div>

          {selectedDate && (
            <button
              type="button"
              onClick={() => setSelectedDate('')}
              className="px-3 py-2 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold transition-colors cursor-pointer"
            >
              Hari Ini
            </button>
          )}

          <button
            type="button"
            onClick={() => void loadData()}
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={15} className={isLoading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="rounded-2xl bg-red-50 border border-red-200 p-4 flex items-center justify-between gap-4 text-sm text-red-800">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadData()}
            className="px-3 py-1.5 rounded-lg bg-red-600 text-white font-semibold text-xs hover:bg-red-700 cursor-pointer shrink-0"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* Active Date Banner */}
      {summary && (
        <div className="text-xs font-semibold text-stone-500">
          Menampilkan ringkasan untuk tanggal:{' '}
          <span className="text-stone-900 font-bold">{formatDateLong(summary.date)}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-[#2C1A12] to-[#4A2C1D] text-white rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-200/90">
              Total Omzet Hari Ini
            </span>
            <div className="p-2 rounded-xl bg-white/10 text-amber-300">
              <Wallet size={18} />
            </div>
          </div>
          <div>
            <p className="text-2xl font-extrabold tabular-nums">
              {formatRupiah(summary?.today_revenue ?? 0)}
            </p>
            <p className="text-xs text-amber-100/75 mt-1 tabular-nums">
              Subtotal {formatRupiah(summary?.today_subtotal ?? 0)} &bull; PPN{' '}
              {formatRupiah(summary?.today_tax ?? 0)}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Jumlah Transaksi
            </span>
            <div className="p-2 rounded-xl bg-amber-100 text-amber-800">
              <Receipt size={18} />
            </div>
          </div>
          <div>
            <p className="text-2xl font-extrabold text-stone-900 tabular-nums">
              {summary?.today_transactions_count ?? 0}
            </p>
            <p className="text-xs text-stone-500 mt-1">Transaksi selesai tercatat</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Item Terjual
            </span>
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
              <ShoppingBag size={18} />
            </div>
          </div>
          <div>
            <p className="text-2xl font-extrabold text-stone-900 tabular-nums">
              {summary?.today_items_sold ?? 0}
            </p>
            <p className="text-xs text-stone-500 mt-1">Total porsi / gelas terjual</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Rata-rata Transaksi
            </span>
            <div className="p-2 rounded-xl bg-orange-100 text-orange-800">
              <TrendingUp size={18} />
            </div>
          </div>
          <div>
            <p className="text-2xl font-extrabold text-stone-900 tabular-nums">
              {formatRupiah(summary?.average_order_value ?? 0)}
            </p>
            <p className="text-xs text-stone-500 mt-1">Nilai rata-rata per struk</p>
          </div>
        </div>
      </div>

      {/* Payment Breakdown & Top Products */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Payment Breakdown */}
        <section className="lg:col-span-5 bg-white rounded-2xl border border-stone-200 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-stone-900">
              Ringkasan Metode Pembayaran
            </h2>
            <span className="text-xs font-semibold text-stone-500">Tunai vs QRIS</span>
          </div>

          <div className="space-y-4">
            {/* Tunai */}
            <div className="p-4 rounded-xl bg-[#FAF7F2] border border-stone-200/80 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-stone-900 text-sm">
                  <Banknote size={18} className="text-emerald-700" />
                  <span>Tunai</span>
                  <span className="text-xs font-semibold text-stone-500">
                    ({summary?.payment_breakdown.Tunai.count ?? 0} transaksi)
                  </span>
                </div>
                <span className="font-extrabold text-stone-900 tabular-nums text-sm">
                  {formatRupiah(tunaiTotal)}
                </span>
              </div>
              <div className="h-2 rounded-full bg-stone-200 overflow-hidden">
                <div
                  className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                  style={{ width: `${tunaiPercent}%` }}
                />
              </div>
              <p className="text-right text-[11px] font-semibold text-stone-500 tabular-nums">
                {tunaiPercent}% dari total omzet
              </p>
            </div>

            {/* QRIS */}
            <div className="p-4 rounded-xl bg-[#FAF7F2] border border-stone-200/80 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-stone-900 text-sm">
                  <QrCode size={18} className="text-amber-700" />
                  <span>QRIS</span>
                  <span className="text-xs font-semibold text-stone-500">
                    ({summary?.payment_breakdown.QRIS.count ?? 0} transaksi)
                  </span>
                </div>
                <span className="font-extrabold text-stone-900 tabular-nums text-sm">
                  {formatRupiah(qrisTotal)}
                </span>
              </div>
              <div className="h-2 rounded-full bg-stone-200 overflow-hidden">
                <div
                  className="h-full bg-amber-600 rounded-full transition-all duration-300"
                  style={{ width: `${qrisPercent}%` }}
                />
              </div>
              <p className="text-right text-[11px] font-semibold text-stone-500 tabular-nums">
                {qrisPercent}% dari total omzet
              </p>
            </div>
          </div>
        </section>

        {/* Top Products */}
        <section className="lg:col-span-7 bg-white rounded-2xl border border-stone-200 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Award size={19} className="text-amber-700" />
              <h2 className="text-base font-extrabold text-stone-900">Produk Terlaris</h2>
            </div>
            <span className="text-xs font-semibold text-stone-500">Top 5 hari ini</span>
          </div>

          {!summary || summary.top_products.length === 0 ? (
            <div className="py-10 text-center text-sm text-stone-500 bg-stone-50 rounded-xl border border-dashed border-stone-200">
              Belum ada penjualan produk pada tanggal ini.
            </div>
          ) : (
            <div className="divide-y divide-stone-100">
              {summary.top_products.map((item, idx) => (
                <div
                  key={`${item.product_id ?? 'deleted'}-${item.product_name}-${idx}`}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 ${
                        idx === 0
                          ? 'bg-amber-600 text-white'
                          : idx === 1
                            ? 'bg-stone-700 text-white'
                            : 'bg-stone-100 text-stone-700'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-stone-900 truncate">
                        {item.product_name}
                      </p>
                      <p className="text-xs text-stone-500 tabular-nums">
                        {item.total_quantity} terjual
                      </p>
                    </div>
                  </div>
                  <span className="font-extrabold text-sm text-amber-800 tabular-nums shrink-0">
                    {formatRupiah(item.total_revenue)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Recent Transactions Table */}
      <section className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-stone-200 bg-[#FAF7F2] flex items-center justify-between">
          <div>
            <h2 className="text-base font-extrabold text-stone-900">Riwayat Transaksi</h2>
            <p className="text-xs text-stone-500">
              Klik baris transaksi untuk melihat rincian item atau cetak ulang struk.
            </p>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-white border border-stone-200 text-stone-700 tabular-nums">
            {totalTransactions} transaksi
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-200 text-xs font-bold uppercase tracking-wider text-stone-500 bg-stone-50/60">
                <th className="py-3 px-5">No. Invoice</th>
                <th className="py-3 px-4">Waktu</th>
                <th className="py-3 px-4">Item</th>
                <th className="py-3 px-4">Metode</th>
                <th className="py-3 px-4 text-right">Total Akhir</th>
                <th className="py-3 px-5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-sm">
              {isLoading && transactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-stone-500">
                    Memuat riwayat transaksi...
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-stone-500">
                    Belum ada transaksi pada tanggal yang dipilih.
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => {
                  const isExpanded = expandedTxId === tx.id;
                  const itemCount = tx.items.reduce((sum, i) => sum + i.quantity, 0);

                  return (
                    <Fragment key={tx.id}>
                      <tr
                        onClick={() => setExpandedTxId(isExpanded ? null : tx.id)}
                        className={`cursor-pointer transition-colors ${
                          isExpanded ? 'bg-amber-50/60' : 'hover:bg-stone-50'
                        }`}
                      >
                        <td className="py-3.5 px-5 font-mono font-bold text-stone-900 text-xs sm:text-sm whitespace-nowrap">
                          {tx.invoice_no}
                        </td>
                        <td className="py-3.5 px-4 text-stone-600 text-xs sm:text-sm whitespace-nowrap">
                          {formatDateTime(tx.created_at)}
                        </td>
                        <td className="py-3.5 px-4 text-stone-700 tabular-nums whitespace-nowrap">
                          {itemCount} item ({tx.items.length} menu)
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                              tx.payment_method === 'Tunai'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-900'
                            }`}
                          >
                            {tx.payment_method === 'Tunai' ? (
                              <Banknote size={12} />
                            ) : (
                              <QrCode size={12} />
                            )}
                            {tx.payment_method}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-extrabold text-stone-900 tabular-nums whitespace-nowrap">
                          {formatRupiah(tx.total_amount)}
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenReceipt(tx);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 text-stone-700 text-xs font-semibold transition-colors cursor-pointer"
                            >
                              <Printer size={13} />
                              <span>Struk</span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setExpandedTxId(isExpanded ? null : tx.id);
                              }}
                              className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-200/70 transition-colors cursor-pointer"
                              aria-label={isExpanded ? 'Tutup rincian' : 'Lihat rincian'}
                            >
                              {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                            </button>
                          </div>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-[#FAF7F2]/90">
                          <td colSpan={6} className="px-5 py-4">
                            <div className="bg-white rounded-xl border border-stone-200 p-4 space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-stone-100">
                                <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                                  Rincian Item &bull; {tx.invoice_no}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => onOpenReceipt(tx)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2C1A12] hover:bg-amber-800 text-white text-xs font-bold transition-colors cursor-pointer"
                                >
                                  <Printer size={13} />
                                  <span>Lihat &amp; Cetak Struk</span>
                                </button>
                              </div>

                              <div className="divide-y divide-stone-100 text-sm">
                                {tx.items.map((item) => (
                                  <div
                                    key={item.id}
                                    className="py-2 flex items-center justify-between gap-4"
                                  >
                                    <div>
                                      <span className="font-semibold text-stone-900">
                                        {item.product_name}
                                      </span>
                                      <span className="text-xs text-stone-500 ml-2 tabular-nums">
                                        ({item.quantity} &times; {formatRupiah(item.unit_price)})
                                      </span>
                                    </div>
                                    <span className="font-bold text-stone-900 tabular-nums">
                                      {formatRupiah(item.subtotal)}
                                    </span>
                                  </div>
                                ))}
                              </div>

                              <div className="pt-2.5 border-t border-stone-200 grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs tabular-nums">
                                <div>
                                  <span className="text-stone-500 block">Subtotal</span>
                                  <span className="font-bold text-stone-900">
                                    {formatRupiah(tx.subtotal_amount)}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-stone-500 block">PPN 10%</span>
                                  <span className="font-bold text-stone-900">
                                    {formatRupiah(tx.tax_amount)}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-stone-500 block">Total</span>
                                  <span className="font-extrabold text-amber-800">
                                    {formatRupiah(tx.total_amount)}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-stone-500 block">Diterima</span>
                                  <span className="font-bold text-stone-900">
                                    {formatRupiah(tx.cash_received)}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-stone-500 block">Kembalian</span>
                                  <span className="font-bold text-emerald-700">
                                    {formatRupiah(tx.change_amount)}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
