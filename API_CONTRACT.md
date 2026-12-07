# KasirKu — API & Database Contract

Dokumen ini menjadi sumber kebenaran tunggal (Single Source of Truth) untuk worker **Backend**, **Frontend**, dan **Verifier** pada aplikasi POS **KasirKu**.

---

## 1. Struktur Folder & Konvensi Port

```text
/
├── API_CONTRACT.md         # Dokumen kontrak ini
├── README.md               # Panduan menjalankan aplikasi
├── package.json            # Root scripts (install:all, dev, build, seed, test)
├── backend/                # Express + TypeScript + SQLite (Port 3001)
└── frontend/               # React + Vite + TypeScript + Tailwind + Lucide (Port 5173)
```

- **Backend URL (dev):** `http://localhost:3001` (env `PORT`, default `3001`)
- **Frontend URL (dev):** `http://localhost:5173`
- **Vite Proxy (`frontend/vite.config.ts`):**
  - `/api` -> `http://localhost:3001`
  - `/images` -> `http://localhost:3001`
- **CORS:** Backend mengaktifkan CORS untuk development (`cors()`).
- **Root `package.json` scripts (wajib konsisten):**
  - `npm run dev` — menjalankan backend & frontend secara bersamaan
  - `npm run dev:backend` — menjalankan backend dev server
  - `npm run dev:frontend` — menjalankan frontend dev server
  - `npm run build` — menjalankan build backend lalu frontend (`npm --prefix backend run build && npm --prefix frontend run build`)
  - `npm run seed` — menjalankan script seed database di backend
  - `npm run test:api` — menjalankan automated API test di backend

---

## 2. Schema Database SQLite

Lokasi file SQLite: `backend/data/kasirku.db` (folder `data/` dibuat otomatis saat inisialisasi).
Wajib mengaktifkan `PRAGMA foreign_keys = ON;`.

### Tabel `products`

| Kolom | Tipe SQLite | Constraint | Keterangan |
|---|---|---|---|
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | ID unik produk |
| `name` | `TEXT` | `NOT NULL` | Nama produk |
| `category` | `TEXT` | `NOT NULL CHECK (category IN ('Kopi', 'Non-Kopi', 'Makanan'))` | Kategori produk |
| `price` | `INTEGER` | `NOT NULL CHECK (price >= 0)` | Harga dalam Rupiah (integer) |
| `stock` | `INTEGER` | `NOT NULL DEFAULT 0 CHECK (stock >= 0)` | Jumlah stok tersedia |
| `image_url` | `TEXT` | `NOT NULL DEFAULT ''` | URL/path gambar (mis. `/images/kopi-susu.svg` atau kosong) |
| `created_at` | `TEXT` | `NOT NULL DEFAULT (datetime('now', 'localtime'))` | Waktu pembuatan |
| `updated_at` | `TEXT` | `NOT NULL DEFAULT (datetime('now', 'localtime'))` | Waktu pembaruan terakhir |

### Tabel `transactions`

| Kolom | Tipe SQLite | Constraint | Keterangan |
|---|---|---|---|
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | ID unik transaksi |
| `invoice_no` | `TEXT` | `NOT NULL UNIQUE` | Format: `INV-YYYYMMDD-XXXX` |
| `subtotal_amount` | `INTEGER` | `NOT NULL CHECK (subtotal_amount >= 0)` | Jumlah sebelum PPN |
| `tax_amount` | `INTEGER` | `NOT NULL CHECK (tax_amount >= 0)` | PPN 10% (`Math.round(subtotal_amount * 0.10)`) |
| `total_amount` | `INTEGER` | `NOT NULL CHECK (total_amount >= 0)` | `subtotal_amount + tax_amount` |
| `payment_method` | `TEXT` | `NOT NULL CHECK (payment_method IN ('Tunai', 'QRIS'))` | Metode pembayaran |
| `cash_received` | `INTEGER` | `NOT NULL CHECK (cash_received >= 0)` | Uang diterima (`= total_amount` untuk QRIS) |
| `change_amount` | `INTEGER` | `NOT NULL CHECK (change_amount >= 0)` | Kembalian (`cash_received - total_amount`, `0` untuk QRIS) |
| `created_at` | `TEXT` | `NOT NULL DEFAULT (datetime('now', 'localtime'))` | Timestamp lokal `YYYY-MM-DD HH:MM:SS` |

### Tabel `transaction_items`

| Kolom | Tipe SQLite | Constraint | Keterangan |
|---|---|---|---|
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | ID unik item transaksi |
| `transaction_id` | `INTEGER` | `NOT NULL REFERENCES transactions(id) ON DELETE CASCADE` | Relasi ke `transactions` |
| `product_id` | `INTEGER` | `REFERENCES products(id) ON DELETE SET NULL` | Relasi ke `products` (nullable jika produk dihapus) |
| `product_name` | `TEXT` | `NOT NULL` | Snapshot nama produk saat transaksi |
| `unit_price` | `INTEGER` | `NOT NULL CHECK (unit_price >= 0)` | Snapshot harga satuan saat transaksi |
| `quantity` | `INTEGER` | `NOT NULL CHECK (quantity > 0)` | Jumlah dibeli |
| `subtotal` | `INTEGER` | `NOT NULL CHECK (subtotal >= 0)` | `unit_price * quantity` |

---

## 3. Tipe Data TypeScript Bersama

```ts
export type ProductCategory = 'Kopi' | 'Non-Kopi' | 'Makanan';
export type PaymentMethod = 'Tunai' | 'QRIS';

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
  date: string; // YYYY-MM-DD (waktu lokal)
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

export interface ApiErrorResponse {
  error: string;
  code?: 'VALIDATION_ERROR' | 'NOT_FOUND' | 'INSUFFICIENT_STOCK' | 'INSUFFICIENT_PAYMENT' | 'INTERNAL_ERROR';
  details?: unknown;
}
```

---

## 4. Spesifikasi REST API Endpoints

Semua endpoint mengembalikan `Content-Type: application/json`.

### 4.1 Health Check
- **`GET /api/health`**
  - Response `200`: `{ "status": "ok", "service": "kasirku-backend" }`

### 4.2 Produk (`/api/products`)

1. **`GET /api/products`**
   - Query params (opsional):
     - `search`: string (filter `name` case-insensitive)
     - `category`: `'Kopi' | 'Non-Kopi' | 'Makanan'` (jika kosong atau `'Semua'`, tampilkan semua)
   - Response `200`:
     ```json
     {
       "data": [ /* Product[] */ ]
     }
     ```

2. **`GET /api/products/:id`**
   - Response `200`: `{ "data": Product }`
   - Response `404`: `{ "error": "Produk tidak ditemukan", "code": "NOT_FOUND" }`

3. **`POST /api/products`**
   - Request body:
     ```json
     {
       "name": "Kopi Susu Gula Aren",
       "category": "Kopi",
       "price": 22000,
       "stock": 25,
       "image_url": "/images/kopi-susu-gula-aren.svg"
     }
     ```
   - Validasi: `name` wajib non-kosong, `category` salah satu dari `'Kopi' | 'Non-Kopi' | 'Makanan'`, `price` integer >= 0, `stock` integer >= 0, `image_url` opsional (default `""`).
   - Response `201`: `{ "data": Product }`
   - Response `400`: `ApiErrorResponse` dengan `code: "VALIDATION_ERROR"`.

4. **`PUT /api/products/:id`**
   - Request body (field opsional, minimal 1 field):
     ```json
     {
       "name": "Kopi Susu Aren Jumbo",
       "category": "Kopi",
       "price": 26000,
       "stock": 20,
       "image_url": ""
     }
     ```
   - Response `200`: `{ "data": Product }`
   - Response `400` / `404`: `ApiErrorResponse`.

5. **`PATCH /api/products/:id/stock`** (Update stok cepat)
   - Request body: `{ "stock": 30 }` (set nilai absolut) **ATAU** `{ "delta": 5 }` (tambah/kurangi relatif).
   - Validasi: hasil akhir `stock` wajib integer >= 0.
   - Response `200`: `{ "data": Product }`
   - Response `400` / `404`: `ApiErrorResponse`.

6. **`DELETE /api/products/:id`**
   - Response `200`: `{ "message": "Produk berhasil dihapus", "id": 1 }`
   - Response `404`: `{ "error": "Produk tidak ditemukan", "code": "NOT_FOUND" }`

### 4.3 Transaksi (`/api/transactions`)

1. **`POST /api/transactions`**
   - Request body:
     ```json
     {
       "items": [
         { "product_id": 1, "quantity": 2 },
         { "product_id": 7, "quantity": 1 }
       ],
       "payment_method": "Tunai",
       "cash_received": 100000
     }
     ```
   - Aturan bisnis (wajib dieksekusi secara atomik di dalam satu transaksi SQLite):
     - `items` wajib array non-kosong; setiap `quantity` wajib integer > 0. Jika ada `product_id` duplikat, gabungkan kuantitasnya.
     - Semua `product_id` harus ada di tabel `products` (jika tidak -> `404 NOT_FOUND`).
     - Untuk setiap produk, wajib `product.stock >= quantity`. Jika ada satu saja produk yang stoknya kurang -> rollback seluruh transaksi dan kembalikan `400` dengan `code: "INSUFFICIENT_STOCK"` dan `details: [{ product_id, product_name, requested, available }]`.
     - Perhitungan harga dilakukan di **backend** berdasarkan harga terkini di DB:
       - `subtotal_amount = sum(product.price * quantity)`
       - `tax_amount = Math.round(subtotal_amount * 0.10)`
       - `total_amount = subtotal_amount + tax_amount`
     - Validasi pembayaran:
       - `payment_method` wajib `'Tunai'` atau `'QRIS'`.
       - Jika `'Tunai'`: `cash_received` wajib angka integer >= `total_amount` (jika kurang -> `400 INSUFFICIENT_PAYMENT`). `change_amount = cash_received - total_amount`.
       - Jika `'QRIS'`: `cash_received = total_amount`, `change_amount = 0`.
     - Buat `invoice_no` unik format `INV-YYYYMMDD-XXXX` (nomor urut harian 4 digit, mis. `INV-20261207-0001`).
     - Simpan ke `transactions`, simpan semua item ke `transaction_items`, lalu kurangi `products.stock` sebesar `quantity`.
   - Response `201`: `{ "data": Transaction }` (termasuk array `items`).

2. **`GET /api/transactions`**
   - Query params (opsional):
     - `limit`: integer default `50` (maks 200)
     - `offset`: integer default `0`
     - `date`: string `YYYY-MM-DD` (filter berdasarkan tanggal `created_at`)
   - Response `200`:
     ```json
     {
       "data": [ /* Transaction[] (masing-masing lengkap dengan items[]) */ ],
       "total": 12
     }
     ```
   - Diurutkan terbaru dulu (`ORDER BY created_at DESC, id DESC`).

3. **`GET /api/transactions/:id`**
   - Response `200`: `{ "data": Transaction }` (lengkap dengan `items[]`).
   - Response `404`: `{ "error": "Transaksi tidak ditemukan", "code": "NOT_FOUND" }`.

### 4.4 Laporan (`/api/reports`)

1. **`GET /api/reports/summary`**
   - Query params (opsional):
     - `date`: `YYYY-MM-DD` (default hari ini waktu lokal server).
   - Response `200`:
     ```json
     {
       "data": {
         "date": "2026-12-07",
         "today_revenue": 154000,
         "today_subtotal": 140000,
         "today_tax": 14000,
         "today_transactions_count": 5,
         "today_items_sold": 12,
         "average_order_value": 30800,
         "top_products": [
           {
             "product_id": 1,
             "product_name": "Kopi Susu Gula Aren",
             "total_quantity": 6,
             "total_revenue": 132000
           }
         ],
         "payment_breakdown": {
           "Tunai": { "count": 3, "total": 99000 },
           "QRIS": { "count": 2, "total": 55000 }
         }
       }
     }
     ```
   - `top_products` diurutkan berdasarkan `total_quantity DESC, total_revenue DESC`, maksimal 5 produk terlaris pada tanggal tersebut.

---

## 5. Seed Produk Awal (Minimal 10 Produk)

Backend menyediakan script seed (`npm --prefix backend run seed`) dan auto-seed saat tabel `products` masih kosong. Minimal 12 produk contoh:
- **Kopi (5):** Kopi Susu Gula Aren (Rp 22.000), Americano Iced (Rp 18.000), Caffe Latte (Rp 25.000), Cappuccino (Rp 25.000), Caramel Macchiato (Rp 28.000)
- **Non-Kopi (3):** Matcha Latte (Rp 26.000), Chocolate Signature (Rp 24.000), Lychee Tea (Rp 18.000)
- **Makanan (4):** Croissant Butter (Rp 22.000), Roti Bakar Cokelat Keju (Rp 20.000), Pisang Goreng Crispy (Rp 18.000), Rice Bowl Chicken Teriyaki (Rp 32.000)

Catatan gambar: gunakan aset SVG lokal yang disajikan oleh backend di `/images/*.svg` (atau fallback UI yang bersih di frontend) agar tidak bergantung pada internet dan bebas dari error jaringan/404.
