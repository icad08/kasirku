export type ProductCategory = 'Kopi' | 'Non-Kopi' | 'Makanan';
export type PaymentMethod = 'Tunai' | 'QRIS';

export const PRODUCT_CATEGORIES: readonly ProductCategory[] = [
  'Kopi',
  'Non-Kopi',
  'Makanan',
] as const;

export const PAYMENT_METHODS: readonly PaymentMethod[] = [
  'Tunai',
  'QRIS',
] as const;

export interface Product {
  id: number;
  name: string;
  category: ProductCategory;
  price: number;
  stock: number;
  image_url: string;
  created_at: string;
  updated_at: string;
}

export interface TransactionItem {
  id: number;
  transaction_id: number;
  product_id: number | null;
  product_name: string;
  unit_price: number;
  quantity: number;
  subtotal: number;
}

export interface Transaction {
  id: number;
  invoice_no: string;
  subtotal_amount: number;
  tax_amount: number;
  total_amount: number;
  payment_method: PaymentMethod;
  cash_received: number;
  change_amount: number;
  created_at: string;
  items: TransactionItem[];
}

export interface TopProductSummary {
  product_id: number | null;
  product_name: string;
  total_quantity: number;
  total_revenue: number;
}

export interface ReportSummary {
  date: string;
  today_revenue: number;
  today_subtotal: number;
  today_tax: number;
  today_transactions_count: number;
  today_items_sold: number;
  average_order_value: number;
  top_products: TopProductSummary[];
  payment_breakdown: {
    Tunai: { count: number; total: number };
    QRIS: { count: number; total: number };
  };
}

export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'INSUFFICIENT_STOCK'
  | 'INSUFFICIENT_PAYMENT'
  | 'INTERNAL_ERROR';

export interface ApiErrorResponse {
  error: string;
  code?: ApiErrorCode;
  details?: unknown;
}
