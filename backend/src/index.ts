import Fastify from 'fastify';
import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import { PrismaClient } from '@prisma/client';
import authRoutes from './routes/auth';
import assetRoutes from './routes/assets';
import transactionRoutes from './routes/transactions';
import portfolioRoutes from './routes/portfolio';

const prisma = new PrismaClient();

const fastify = Fastify({
  logger: true,
});

// Register plugins
fastify.register(cors, {
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
});

fastify.register(jwt, {
  secret: process.env.JWT_SECRET || 'your-secret-key',
});

// Health check
fastify.get('/health', async () => {
  return { status: 'ok' };
});

// Register routes
fastify.register(authRoutes, { prefix: '/api/auth' });
fastify.register(assetRoutes, { prefix: '/api/assets' });
fastify.register(transactionRoutes, { prefix: '/api/transactions' });
fastify.register(portfolioRoutes, { prefix: '/api/portfolio' });

const start = async () => {
  try {
    const port = Number(process.env.PORT) || 3001;
    await fastify.listen({ port, host: '0.0.0.0' });
    console.log(`Server listening on port ${port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();

// Graceful shutdown
process.on('SIGTERM', async () => {
  await fastify.close();
  await prisma.$disconnect();
});

