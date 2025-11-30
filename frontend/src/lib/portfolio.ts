import api from './api';

export interface AssetHolding {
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

export interface PortfolioSummary {
  holdings: AssetHolding[];
  summary: {
    totalCost: number;
    totalValue: number;
    totalGainLoss: number;
    totalGainLossPercent: number;
    assetCount: number;
  };
}

export interface PerformanceData {
  date: string;
  value: number;
  cost: number;
}

export interface DistributionData {
  symbol: string;
  name: string;
  type: string;
  value: number;
  percentage: number;
}

export const portfolioService = {
  async getSummary(): Promise<PortfolioSummary> {
    const response = await api.get<PortfolioSummary>('/portfolio/summary');
    return response.data;
  },

  async getPerformance(): Promise<PerformanceData[]> {
    const response = await api.get<PerformanceData[]>('/portfolio/performance');
    return response.data;
  },

  async getDistribution(): Promise<DistributionData[]> {
    const response = await api.get<DistributionData[]>('/portfolio/distribution');
    return response.data;
  },
};

