const MONTHS_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const FULL_MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function formatRupiah(amount: number): string {
  const safeValue = Number.isFinite(amount) ? Math.round(amount) : 0;
  const prefix = safeValue < 0 ? '-Rp ' : 'Rp ';
  return prefix + Math.abs(safeValue).toLocaleString('id-ID');
}

export function calculateTax(subtotal: number): number {
  return Math.round(subtotal * 0.1);
}

/**
 * Formats SQLite local timestamp `YYYY-MM-DD HH:MM:SS` or ISO string
 * into readable Indonesian date/time without unwanted UTC shifting.
 */
export function formatDateTime(value: string): string {
  if (!value) return '-';
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if (match) {
    const [, year, monthStr, dayStr, hour, minute] = match;
    const monthIndex = Number(monthStr) - 1;
    const monthLabel = MONTHS_ID[monthIndex] ?? monthStr;
    const day = Number(dayStr);
    if (hour !== undefined && minute !== undefined) {
      return `${day} ${monthLabel} ${year}, ${hour}:${minute}`;
    }
    return `${day} ${monthLabel} ${year}`;
  }
  return value;
}

export function formatDateLong(value: string): string {
  if (!value) return '-';
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const [, year, monthStr, dayStr] = match;
    const monthIndex = Number(monthStr) - 1;
    const monthLabel = FULL_MONTHS_ID[monthIndex] ?? monthStr;
    return `${Number(dayStr)} ${monthLabel} ${year}`;
  }
  return value;
}

export function getTodayLocalDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
