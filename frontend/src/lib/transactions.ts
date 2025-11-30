import api from './api';
import { Asset } from './assets';

export interface Transaction {
  id: string;
  assetId: string;
  type: 'BUY' | 'SELL';
  quantity: number;
  price: number;
  date: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  asset: Asset;
}

export const transactionService = {
  async getAll(): Promise<Transaction[]> {
    const response = await api.get<Transaction[]>('/transactions');
    return response.data;
  },

  async getByAssetId(assetId: string): Promise<Transaction[]> {
    const response = await api.get<Transaction[]>(`/transactions/asset/${assetId}`);
    return response.data;
  },

  async getById(id: string): Promise<Transaction> {
    const response = await api.get<Transaction>(`/transactions/${id}`);
    return response.data;
  },

  async create(
    assetId: string,
    type: 'BUY' | 'SELL',
    quantity: number,
    price: number,
    date: string,
    notes?: string
  ): Promise<Transaction> {
    const response = await api.post<Transaction>('/transactions', {
      assetId,
      type,
      quantity,
      price,
      date,
      notes,
    });
    return response.data;
  },

  async update(
    id: string,
    quantity?: number,
    price?: number,
    date?: string,
    notes?: string
  ): Promise<Transaction> {
    const response = await api.put<Transaction>(`/transactions/${id}`, {
      quantity,
      price,
      date,
      notes,
    });
    return response.data;
  },

  async delete(id: string): Promise<void> {
    await api.delete(`/transactions/${id}`);
  },
};

