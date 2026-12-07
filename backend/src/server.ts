import { createApp } from './app';

const PORT = process.env.PORT ? Number(process.env.PORT) : 3001;
const { app, db } = createApp();

const server = app.listen(PORT, () => {
  console.log(`KasirKu backend berjalan di http://localhost:${PORT}`);
});

function shutdown(signal: string): void {
  console.log(`Menerima sinyal ${signal}, menutup server KasirKu...`);
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
