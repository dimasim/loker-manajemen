import { env } from './core/config/env';
import app from './app';
import { DatabaseClient } from './core/database/prisma.client';

const PORT = env.PORT;
const SHUTDOWN_TIMEOUT_MS = 10_000;

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 [Backend] Server berjalan di http://localhost:${PORT}`);
  console.log(`🩺 [Backend] Healthcheck : http://localhost:${PORT}/api/health`);
  console.log(`🔐 [Backend] Auth Module : http://localhost:${PORT}/api/auth`);
});

let isShuttingDown = false;

// Graceful Shutdown dengan batas waktu maksimum 10 detik
const handleGracefulShutdown = (signal: string) => {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`\n🛑 Menerima sinyal ${signal}. Memulai proses graceful shutdown...`);

  const forceExitTimer = setTimeout(() => {
    console.error('⚠️ Graceful shutdown melebihi batas waktu (10s). Memaksa proses berhenti.');
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);
  forceExitTimer.unref();

  server.close(async () => {
    console.log('🔒 HTTP Server ditutup.');
    try {
      await DatabaseClient.disconnect();
      console.log('📦 Koneksi database PostgreSQL ditutup.');
      process.exit(0);
    } catch (error) {
      console.error('❌ Gagal menutup koneksi database:', error);
      process.exit(1);
    }
  });
};

process.on('SIGTERM', () => handleGracefulShutdown('SIGTERM'));
process.on('SIGINT', () => handleGracefulShutdown('SIGINT'));
