import { BarChart3, Coffee, Package, ShoppingBag } from 'lucide-react';
import { formatDateLong, getTodayLocalDateString } from '../utils/format';

export type ActiveTab = 'pos' | 'products' | 'reports';

interface NavbarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  cartCount: number;
}

const NAV_ITEMS: Array<{
  id: ActiveTab;
  label: string;
  shortLabel: string;
  Icon: typeof ShoppingBag;
}> = [
  { id: 'pos', label: 'Kasir (POS)', shortLabel: 'Kasir', Icon: ShoppingBag },
  { id: 'products', label: 'Produk', shortLabel: 'Produk', Icon: Package },
  { id: 'reports', label: 'Riwayat & Laporan', shortLabel: 'Laporan', Icon: BarChart3 },
];

export function Navbar({ activeTab, onTabChange, cartCount }: NavbarProps) {
  const todayLabel = formatDateLong(getTodayLocalDateString());

  return (
    <header className="no-print sticky top-0 z-30 bg-[#2C1A12] text-stone-100 shadow-md border-b border-amber-900/40">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onTabChange('pos')}
          className="flex items-center gap-3 text-left group focus:outline-none"
        >
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center shadow-inner ring-1 ring-amber-400/30 group-hover:scale-105 transition-transform">
            <Coffee className="text-white" size={22} strokeWidth={2.2} />
          </div>
          <div className="leading-tight">
            <span className="text-lg font-extrabold tracking-tight text-white block">
              KasirKu
            </span>
            <span className="text-[11px] font-medium text-amber-200/80 hidden sm:block">
              Coffee &amp; Eatery POS
            </span>
          </div>
        </button>

        {/* Navigation Tabs */}
        <nav className="flex items-center gap-1 sm:gap-1.5 bg-stone-950/35 p-1 rounded-xl border border-white/10">
          {NAV_ITEMS.map(({ id, label, shortLabel, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTabChange(id)}
                className={`relative flex items-center gap-2 px-3 sm:px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-amber-600 text-white shadow-sm'
                    : 'text-stone-300 hover:text-white hover:bg-white/10'
                }`}
              >
                <Icon size={17} />
                <span className="hidden md:inline">{label}</span>
                <span className="md:hidden">{shortLabel}</span>
                {id === 'pos' && cartCount > 0 && (
                  <span
                    className={`ml-0.5 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold tabular-nums ${
                      isActive ? 'bg-white text-amber-800' : 'bg-amber-500 text-stone-950'
                    }`}
                  >
                    {cartCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Date Indicator */}
        <div className="hidden lg:flex items-center gap-2 text-xs font-medium text-amber-100/80 bg-white/5 px-3 py-1.5 rounded-lg border border-white/10">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          <span>{todayLabel}</span>
        </div>
      </div>
    </header>
  );
}
