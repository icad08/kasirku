import { createDatabase, resolveDbPath, seedProducts } from './db';

const reset = process.argv.includes('--reset');
const dbPath = resolveDbPath();
const db = createDatabase(dbPath);

try {
  const result = seedProducts(db, { reset });
  if (result.seeded) {
    console.log(
      `[KasirKu Seed] Berhasil mengisi ${result.count} produk awal ke ${dbPath}${reset ? ' (mode --reset)' : ''}.`
    );
  } else {
    console.log(
      `[KasirKu Seed] Tabel products sudah berisi ${result.count} produk di ${dbPath}. Gunakan --reset untuk mereset data.`
    );
  }
} finally {
  db.close();
}
