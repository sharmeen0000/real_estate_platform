import app from './app';
import { env } from './config/environment';
import { prisma } from './config/database';

const PORT = env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`
  🏛️  ======================================================
  🏛️  ApnaProperty REST API Service
  🏛️  Environment: ${env.NODE_ENV}
  🏛️  Port:        ${PORT}
  🏛️  Health:      http://localhost:${PORT}/api/v1/health
  🏛️  Frontend:    ${env.FRONTEND_URL}
  🏛️  ======================================================
  `);
});

// Graceful shutdown handling
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
    void prisma.$disconnect().finally(() => process.exit(0));
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
    void prisma.$disconnect().finally(() => process.exit(0));
  });
});

export default server;
