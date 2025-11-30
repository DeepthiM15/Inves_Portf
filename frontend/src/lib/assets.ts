import api from './api';

export interface Asset {
  id: string;
  symbol: string;
  name: string;
  type: 'STOCK' | 'CRYPTO';
  createdAt: string;
  updatedAt: string;
}

export const assetService = {
  async getAll(): Promise<Asset[]> {
    const response = await api.get<Asset[]>('/assets');
    return response.data;
  },

  async getById(id: string): Promise<Asset> {
    const response = await api.get<Asset>(`/assets/${id}`);
    return response.data;
  },

  async create(symbol: string, name: string, type: 'STOCK' | 'CRYPTO'): Promise<Asset> {
    const response = await api.post<Asset>('/assets', { symbol, name, type });
    return response.data;
  },

  async update(id: string, name: string): Promise<Asset> {
    const response = await api.put<Asset>(`/assets/${id}`, { name });
    return response.data;
  },

  async delete(id: string): Promise<void> {
    await api.delete(`/assets/${id}`);
  },
};

