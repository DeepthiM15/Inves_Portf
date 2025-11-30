import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { authenticate } from '../utils/auth';

const prisma = new PrismaClient();

const createTransactionSchema = z.object({
  assetId: z.string(),
  type: z.enum(['BUY', 'SELL']),
  quantity: z.number().positive(),
  price: z.number().positive(),
  date: z.string().datetime(),
  notes: z.string().optional(),
});

const updateTransactionSchema = z.object({
  quantity: z.number().positive().optional(),
  price: z.number().positive().optional(),
  date: z.string().datetime().optional(),
  notes: z.string().optional(),
});

export default async function transactionRoutes(fastify: FastifyInstance) {
  // Get all transactions for authenticated user
  fastify.get(
    '/',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { userId: string; email: string };
        const transactions = await prisma.transaction.findMany({
          where: { userId: user.userId },
          include: {
            asset: true,
          },
          orderBy: { date: 'desc' },
        });
        
        return reply.send(transactions);
      } catch (error) {
        reply.status(500).send({ error: 'Internal server error' });
      }
    }
  );
  
  // Get transactions for a specific asset
  fastify.get(
    '/asset/:assetId',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { assetId } = request.params as { assetId: string };
        const user = request.user as { userId: string; email: string };
        
        // Verify asset belongs to user
        const asset = await prisma.asset.findFirst({
          where: {
            id: assetId,
            userId: user.userId,
          },
        });
        
        if (!asset) {
          return reply.status(404).send({ error: 'Asset not found' });
        }
        
        const transactions = await prisma.transaction.findMany({
          where: {
            assetId,
            userId: user.userId,
          },
          include: {
            asset: true,
          },
          orderBy: { date: 'desc' },
        });
        
        return reply.send(transactions);
      } catch (error) {
        reply.status(500).send({ error: 'Internal server error' });
      }
    }
  );
  
  // Get single transaction
  fastify.get(
    '/:id',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { id } = request.params as { id: string };
        const user = request.user as { userId: string; email: string };
        
        const transaction = await prisma.transaction.findFirst({
          where: {
            id,
            userId: user.userId,
          },
          include: {
            asset: true,
          },
        });
        
        if (!transaction) {
          return reply.status(404).send({ error: 'Transaction not found' });
        }
        
        return reply.send(transaction);
      } catch (error) {
        reply.status(500).send({ error: 'Internal server error' });
      }
    }
  );
  
  // Create transaction
  fastify.post(
    '/',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const body = createTransactionSchema.parse(request.body);
        const user = request.user as { userId: string; email: string };
        
        // Verify asset belongs to user
        const asset = await prisma.asset.findFirst({
          where: {
            id: body.assetId,
            userId: user.userId,
          },
        });
        
        if (!asset) {
          return reply.status(404).send({ error: 'Asset not found' });
        }
        
        const transaction = await prisma.transaction.create({
          data: {
            userId: user.userId,
            assetId: body.assetId,
            type: body.type,
            quantity: body.quantity,
            price: body.price,
            date: new Date(body.date),
            notes: body.notes,
          },
          include: {
            asset: true,
          },
        });
        
        return reply.status(201).send(transaction);
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.status(400).send({ error: error.errors });
        }
        reply.status(500).send({ error: 'Internal server error' });
      }
    }
  );
  
  // Update transaction
  fastify.put(
    '/:id',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { id } = request.params as { id: string };
        const body = updateTransactionSchema.parse(request.body);
        const user = request.user as { userId: string; email: string };
        
        const transaction = await prisma.transaction.findFirst({
          where: {
            id,
            userId: user.userId,
          },
        });
        
        if (!transaction) {
          return reply.status(404).send({ error: 'Transaction not found' });
        }
        
        const updateData: any = {};
        if (body.quantity !== undefined) updateData.quantity = body.quantity;
        if (body.price !== undefined) updateData.price = body.price;
        if (body.date !== undefined) updateData.date = new Date(body.date);
        if (body.notes !== undefined) updateData.notes = body.notes;
        
        const updated = await prisma.transaction.update({
          where: { id },
          data: updateData,
          include: {
            asset: true,
          },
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
  
  // Delete transaction
  fastify.delete(
    '/:id',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { id } = request.params as { id: string };
        const user = request.user as { userId: string; email: string };
        
        const transaction = await prisma.transaction.findFirst({
          where: {
            id,
            userId: user.userId,
          },
        });
        
        if (!transaction) {
          return reply.status(404).send({ error: 'Transaction not found' });
        }
        
        await prisma.transaction.delete({
          where: { id },
        });
        
        return reply.send({ message: 'Transaction deleted successfully' });
      } catch (error) {
        reply.status(500).send({ error: 'Internal server error' });
      }
    }
  );
}

