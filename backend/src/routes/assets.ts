import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { authenticate } from '../utils/auth';

const prisma = new PrismaClient();

const createAssetSchema = z.object({
  symbol: z.string().min(1),
  name: z.string().min(1),
  type: z.enum(['STOCK', 'CRYPTO']),
});

const updateAssetSchema = z.object({
  name: z.string().min(1).optional(),
});

export default async function assetRoutes(fastify: FastifyInstance) {
  // Get all assets for authenticated user
  fastify.get(
    '/',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { userId: string; email: string };
        const assets = await prisma.asset.findMany({
          where: { userId: user.userId },
          include: {
            transactions: {
              orderBy: { date: 'desc' },
            },
          },
        });
        
        return reply.send(assets);
      } catch (error) {
        reply.status(500).send({ error: 'Internal server error' });
      }
    }
  );
  
  // Get single asset
  fastify.get(
    '/:id',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { id } = request.params as { id: string };
        const user = request.user as { userId: string; email: string };
        
        const asset = await prisma.asset.findFirst({
          where: {
            id,
            userId: user.userId,
          },
          include: {
            transactions: {
              orderBy: { date: 'desc' },
            },
          },
        });
        
        if (!asset) {
          return reply.status(404).send({ error: 'Asset not found' });
        }
        
        return reply.send(asset);
      } catch (error) {
        reply.status(500).send({ error: 'Internal server error' });
      }
    }
  );
  
  // Create asset
  fastify.post(
    '/',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const body = createAssetSchema.parse(request.body);
        const user = request.user as { userId: string; email: string };
        
        // Check if asset already exists for this user
        const existing = await prisma.asset.findUnique({
          where: {
            userId_symbol_type: {
              userId: user.userId,
              symbol: body.symbol.toUpperCase(),
              type: body.type,
            },
          },
        });
        
        if (existing) {
          return reply.status(400).send({ error: 'Asset already exists' });
        }
        
        const asset = await prisma.asset.create({
          data: {
            userId: user.userId,
            symbol: body.symbol.toUpperCase(),
            name: body.name,
            type: body.type,
          },
        });
        
        return reply.status(201).send(asset);
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.status(400).send({ error: error.errors });
        }
        reply.status(500).send({ error: 'Internal server error' });
      }
    }
  );
  
  // Update asset
  fastify.put(
    '/:id',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { id } = request.params as { id: string };
        const body = updateAssetSchema.parse(request.body);
        const user = request.user as { userId: string; email: string };
        
        const asset = await prisma.asset.findFirst({
          where: {
            id,
            userId: user.userId,
          },
        });
        
        if (!asset) {
          return reply.status(404).send({ error: 'Asset not found' });
        }
        
        const updated = await prisma.asset.update({
          where: { id },
          data: body,
        });
        
        return reply.send(updated);
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.status(400).send({ error: error.errors });
        }
        reply.status(500).send({ error: 'Internal server error' });
      }
    }
  );
  
  // Delete asset
  fastify.delete(
    '/:id',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { id } = request.params as { id: string };
        const user = request.user as { userId: string; email: string };
        
        const asset = await prisma.asset.findFirst({
          where: {
            id,
            userId: user.userId,
          },
        });
        
        if (!asset) {
          return reply.status(404).send({ error: 'Asset not found' });
        }
        
        await prisma.asset.delete({
          where: { id },
        });
        
        return reply.send({ message: 'Asset deleted successfully' });
      } catch (error) {
        reply.status(500).send({ error: 'Internal server error' });
      }
    }
  );
}

