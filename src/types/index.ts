export interface Transaction {
  id: string;
  datetime: string;
  product: string;
  litres: number;
  pricePerL: number;
  amount: number;
  email?: string;
  manufacturerName?: string;
  manufacturerLocation?: string;
  supplier?: string;
  supplierAcronym?: string;
  productCategory?: string;
  productType?: string;
  productVariation?: string;
  sku?: string;
  productConcentrate?: boolean;
}

export interface PourConfig {
  product: string;
  mode: 'on-demand' | 'target' | 'preset';
  flowLpm: number;
  kFactor: number;
  pricePerL: number;
  targetL?: number;
  presetL?: number;
  email?: string;
}

export interface PourState {
  volume: number;
  amount: number;
  time: number;
  isPouring: boolean;
}

export interface Product {
  id: string;
  name: string;
  pricePerL: number;
  kFactor: number;
  manufacturerName?: string;
  manufacturerLocation?: string;
  productCategory?: string;
  productType?: string;
  productVariation?: string;
  supplier?: string;
  supplierAcronym?: string;
  sku?: string;
  productConcentrate?: boolean;
}

