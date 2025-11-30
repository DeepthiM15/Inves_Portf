import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { PrismaClient } from '@prisma/client';
import { authenticate } from '../utils/auth';

const prisma = new PrismaClient();


interface AssetHolding {
  assetId: string;
  symbol: string;
  name: string;
  type: string;
  quantity: number;
  averageBuyPrice: number;
  totalCost: number;
  currentPrice?: number;
  currentValue?: number;
  gainLoss?: number;
  gainLossPercent?: number;
}

export default async function portfolioRoutes(fastify: FastifyInstance) {
  // Get portfolio summary
  fastify.get(
    '/summary',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { userId: string; email: string };
        const assets = await prisma.asset.findMany({
          where: { userId: user.userId },
          include: {
            transactions: {
              orderBy: { date: 'asc' },
            },
          },
        });
        
        const holdings: AssetHolding[] = [];
        let totalCost = 0;
        let totalValue = 0;
        
        for (const asset of assets) {
          let quantity = 0;
          let totalBuyCost = 0;
          let totalBuyQuantity = 0;
          
          // Calculate current holdings using FIFO-like approach
          for (const tx of asset.transactions) {
            if (tx.type === 'BUY') {
              quantity += tx.quantity;
              totalBuyCost += tx.quantity * tx.price;
              totalBuyQuantity += tx.quantity;
            } else if (tx.type === 'SELL') {
              quantity -= tx.quantity;
              // When selling, reduce cost basis proportionally
              if (totalBuyQuantity > 0) {
                const costPerUnit = totalBuyCost / totalBuyQuantity;
                totalBuyCost -= tx.quantity * costPerUnit;
                totalBuyQuantity -= tx.quantity;
              }
            }
          }
          
          if (quantity > 0 && totalBuyQuantity > 0) {
            const averageBuyPrice = totalBuyCost / totalBuyQuantity;
            
            // For now, we'll use the last transaction price as current price
            // In production, you'd fetch real-time prices from an API
            const lastTransaction = asset.transactions[asset.transactions.length - 1];
            const currentPrice = lastTransaction?.price || averageBuyPrice;
            const currentValue = quantity * currentPrice;
            const totalCostForAsset = quantity * averageBuyPrice;
            const gainLoss = currentValue - totalCostForAsset;
            const gainLossPercent = totalCostForAsset > 0 ? (gainLoss / totalCostForAsset) * 100 : 0;
            
            holdings.push({
              assetId: asset.id,
              symbol: asset.symbol,
              name: asset.name,
              type: asset.type,
              quantity,
              averageBuyPrice,
              totalCost: totalCostForAsset,
              currentPrice,
              currentValue,
              gainLoss,
              gainLossPercent,
            });
            
            totalCost += totalCostForAsset;
            totalValue += currentValue;
          }
        }
        
        const totalGainLoss = totalValue - totalCost;
        const totalGainLossPercent = totalCost > 0 ? (totalGainLoss / totalCost) * 100 : 0;
        
        return reply.send({
          holdings,
          summary: {
            totalCost,
            totalValue,
            totalGainLoss,
            totalGainLossPercent,
            assetCount: holdings.length,
          },
        });
      } catch (error) {
        console.error('Portfolio summary error:', error);
        reply.status(500).send({ error: 'Internal server error' });
      }
    }
  );
  
  // Get portfolio performance over time
  fastify.get(
    '/performance',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { userId: string; email: string };
        const transactions = await prisma.transaction.findMany({
          where: { userId: user.userId },
          include: {
            asset: true,
          },
          orderBy: { date: 'asc' },
        });
        
        // Group transactions by date and calculate portfolio value over time
        const performanceData: Array<{ date: string; value: number; cost: number }> = [];
        const dateMap = new Map<string, { cost: number; value: number }>();
        
        // Calculate cumulative portfolio value day by day
        const assetHoldings = new Map<string, { quantity: number; totalCost: number }>();
        
        for (const tx of transactions) {
          const dateKey = tx.date.toISOString().split('T')[0];
          
          if (!dateMap.has(dateKey)) {
            dateMap.set(dateKey, { cost: 0, value: 0 });
          }
          
          const current = assetHoldings.get(tx.assetId) || { quantity: 0, totalCost: 0 };
          
          if (tx.type === 'BUY') {
            current.quantity += tx.quantity;
            current.totalCost += tx.quantity * tx.price;
          } else if (tx.type === 'SELL') {
            const avgCost = current.totalCost / (current.quantity || 1);
            current.quantity -= tx.quantity;
            current.totalCost -= tx.quantity * avgCost;
          }
          
          assetHoldings.set(tx.assetId, current);
          
          // Calculate total portfolio value for this date
          let totalCost = 0;
          let totalValue = 0;
          
          for (const [assetId, holding] of assetHoldings.entries()) {
            if (holding.quantity > 0) {
              totalCost += holding.totalCost;
              // Use the last transaction price for this asset as current price
              // In production, fetch real-time prices from an API
              const assetTransactions = transactions.filter((t: typeof transactions[0]) => t.assetId === assetId);
              const lastTx = assetTransactions[assetTransactions.length - 1];
              const currentPrice = lastTx?.price || (holding.totalCost / holding.quantity);
              totalValue += holding.quantity * currentPrice;
            }
          }
          
          const dayData = dateMap.get(dateKey)!;
          dayData.cost = totalCost;
          dayData.value = totalValue;
        }
        
        // Convert to array format
        for (const [date, data] of dateMap.entries()) {
          performanceData.push({
            date,
            value: data.value,
            cost: data.cost,
          });
        }
        
        // Sort by date
        performanceData.sort((a, b) => a.date.localeCompare(b.date));
        
        return reply.send(performanceData);
      } catch (error) {
        console.error('Portfolio performance error:', error);
        reply.status(500).send({ error: 'Internal server error' });
      }
    }
  );
  
  // Get portfolio distribution (for pie chart)
  fastify.get(
    '/distribution',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { userId: string; email: string };
        const assets = await prisma.asset.findMany({
          where: { userId: user.userId },
          include: {
            transactions: {
              orderBy: { date: 'asc' },
            },
          },
        });
        
        const distribution: Array<{
          symbol: string;
          name: string;
          type: string;
          value: number;
          percentage: number;
        }> = [];
        
        let totalValue = 0;
        const assetValues: Array<{ symbol: string; name: string; type: string; value: number }> = [];
        
        for (const asset of assets) {
          let quantity = 0;
          let totalBuyCost = 0;
          
          for (const tx of asset.transactions) {
            if (tx.type === 'BUY') {
              quantity += tx.quantity;
              totalBuyCost += tx.quantity * tx.price;
            } else if (tx.type === 'SELL') {
              quantity -= tx.quantity;
            }
          }
          
          if (quantity > 0) {
            const totalBuyQuantity = asset.transactions
              .filter((t: typeof asset.transactions[0]) => t.type === 'BUY')
              .reduce((sum: number, t: typeof asset.transactions[0]) => sum + t.quantity, 0);
            const avgPrice = totalBuyQuantity > 0 ? totalBuyCost / totalBuyQuantity : 0;
            const lastPrice = asset.transactions[asset.transactions.length - 1]?.price || avgPrice;
            const value = quantity * lastPrice;
            
            assetValues.push({
              symbol: asset.symbol,
              name: asset.name,
              type: asset.type,
              value,
            });
            
            totalValue += value;
          }
        }
        
        // Calculate percentages
        for (const asset of assetValues) {
          distribution.push({
            ...asset,
            percentage: totalValue > 0 ? (asset.value / totalValue) * 100 : 0,
          });
        }
        
        return reply.send(distribution);
      } catch (error) {
        console.error('Portfolio distribution error:', error);
        reply.status(500).send({ error: 'Internal server error' });
      }
    }
  );
}

