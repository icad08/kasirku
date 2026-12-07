# KasirKu — Aplikasi Point of Sale (POS) UMKM & Coffee Shop

**KasirKu** adalah aplikasi kasir (Point of Sale) full-stack berbasis web untuk coffee shop dan UMKM, dilengkapi transaksi atomic dengan perhitungan PPN 10%, manajemen stok produk real-time, cetak struk pembayaran, serta laporan penjualan harian.

---

## Arsitektur & Tech Stack

```text
/
├── API_CONTRACT.md   # Kontrak REST API & schema database SQLite
├── package.json      # Root scripts untuk menjalankan backend & frontend
├── backend/          # Node.js + Express + TypeScript + SQLite (Port 3001)
└── frontend/         # React + Vite + TypeScript + Tailwind CSS + Lucide (Port 5173)
```

- **Backend:** Express, TypeScript, `better-sqlite3`, aset gambar produk SVG lokal di `/images/*.svg`, database SQLite tersimpan di `backend/data/kasirku.db`.
- **Frontend:** React + Vite + TypeScript + Tailwind CSS + Lucide Icons dengan Vite proxy `/api` dan `/images` ke `http://localhost:3001`.

---

## Prasyarat

- **Node.js** v18 atau lebih baru (direkomendasikan v20+ / v22+)
- **npm** v9 atau lebih baru

---

## Instalasi

Jalankan perintah berikut dari root folder proyek untuk memasang dependensi `backend` dan `frontend`:

```bash
npm run install:all
```

Atau pasang secara terpisah:

```bash
cd backend && npm install
cd ../frontend && npm install
```

---

## Seed Database Awal

Database SQLite (`backend/data/kasirku.db`) dibuat otomatis beserta 12 produk awal (5 Kopi, 3 Non-Kopi, 4 Makanan) saat backend pertama kali dijalankan.

Anda juga dapat menjalankan seed secara manual:

```bash
# Isi 12 produk awal jika tabel products masih kosong
npm run seed

# Reset seluruh data transaksi & produk lalu isi ulang 12 produk awal
npm --prefix backend run seed -- --reset
```

---

## Menjalankan Aplikasi (Development)

Jalankan backend (`http://localhost:3001`) dan frontend (`http://localhost:5173`) secara bersamaan:

```bash
npm run dev
```

Atau jalankan masing-masing secara terpisah di dua terminal:

```bash
npm run dev:backend
npm run dev:frontend
```

Lalu buka **`http://localhost:5173`** di browser.

---

## Build Production

Untuk mengompilasi TypeScript backend (`backend/dist`) dan bundle production frontend (`frontend/dist`):

```bash
npm run build
```

Untuk menjalankan hasil build backend:

```bash
npm --prefix backend run start
```

---

## Menjalankan Automated API Test

Automated test memverifikasi seed produk, CRUD produk, update stok cepat, validasi stok tidak cukup (`400 INSUFFICIENT_STOCK` tanpa mengubah stok), transaksi Tunai & QRIS (PPN 10%, kembalian, nomor invoice `INV-YYYYMMDD-XXXX`, pengurangan stok), riwayat transaksi, dan ringkasan laporan harian menggunakan database SQLite sementara:

```bash
npm run test:api
```

---

## Ringkasan REST API

Detail lengkap request/response tersedia di [`API_CONTRACT.md`](./API_CONTRACT.md).

| Method | Endpoint | Deskripsi |
|---|---|---|
| `GET` | `/api/health` | Status kesehatan backend |
| `GET` | `/api/products` | Daftar produk (`?search=&category=`) |
| `GET` | `/api/products/:id` | Detail produk |
| `POST` | `/api/products` | Tambah produk baru |
| `PUT` | `/api/products/:id` | Perbarui data produk |
| `PATCH` | `/api/products/:id/stock` | Update stok cepat (`{ stock }` atau `{ delta }`) |
| `DELETE` | `/api/products/:id` | Hapus produk |
| `POST` | `/api/transactions` | Proses pembayaran atomik (validasi stok, PPN 10%, kurangi stok) |
| `GET` | `/api/transactions` | Riwayat transaksi lengkap dengan item (`?limit=&offset=&date=`) |
| `GET` | `/api/transactions/:id` | Detail satu transaksi |
| `GET` | `/api/reports/summary` | Ringkasan penjualan harian, produk terlaris, dan metode bayar |
