export interface StockResult {
  ticker: string;
  name: string;
  price: string;
  reasoning: string;
}

export interface VCPStockData {
  symbol: string;
  name: string;
  current_price: string;
  pivot_point: string; // Display string e.g. "$120.50"
  pivot_price: number; // Numeric value for charting
  contractions: string; // e.g., "3C: -15%, -8%, -3%"
  reasoning: string;
}

export enum ViewState {
  SCANNER = 'SCANNER',
  ANALYZER = 'ANALYZER',
  LEARN = 'LEARN'
}

export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
}