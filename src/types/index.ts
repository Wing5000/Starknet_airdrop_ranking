// src/types/index.ts

export interface Transfer {
  transactionHash: string;
  recipient: string;
  amount: bigint;
  timestamp: number;
  blockNumber: number;
}

export interface RecipientData {
  address: string;
  transferCount: number;
  totalAmount: bigint;
  lastTransferTimestamp: number;
  transfers: Transfer[];
}

export interface StarknetEvent {
  transaction_hash: string;
  block_number: number;
  block_timestamp: number;
  data: string[];
  keys: string[];
}

export interface RpcResponse {
  result: {
    events: StarknetEvent[];
    continuation_token?: string;
  };
}

export interface TokenInfo {
  name: string;
  symbol: string;
  decimals: number;
}

export type SortField = 'transferCount' | 'totalAmount' | 'lastTransferTimestamp';
export type SortOrder = 'asc' | 'desc';

export interface FilterOptions {
  dateRange?: string;
  minAmount?: bigint;
  searchAddress?: string;
}
