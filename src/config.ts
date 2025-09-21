// Configuration for STRK Transfer Analyzer
export const CONFIG = {
  // Source address to analyze transfers from (readonly)
  SOURCE_ADDRESS: '0x05a7a86d6113c8860f90f96ea1c8e70a747333feabb40b0584c3936fa6f86717',
  
  // STRK token contract address on Starknet mainnet
  STRK_CONTRACT: '0x04718f5a0fc34cc1af16a1cdee98ffb20c31f5cd61d6ab07201858f4287c938d',
  
  // Starknet RPC URL - can be overridden by VITE_STARKNET_RPC_URL env var
  RPC_URL: import.meta.env.VITE_STARKNET_RPC_URL || 'https://starknet-mainnet.public.blastapi.io',
  
  // Event fetching configuration
  CHUNK_SIZE: 1000,          // Events per request
  MAX_RPS: 10,               // Rate limiting: max requests per second
  DEFAULT_DATE_RANGE: '90d', // Default time range filter
  
  // UI Configuration
  DEFAULT_PAGE_SIZE: 25,
  AVAILABLE_PAGE_SIZES: [25, 50, 100],
  
  // Event selectors (keccak256 hashes)
  SELECTORS: {
    TRANSFER: '0x99cd8bde557814842a3121e8ddfd433a539b8c9f14bf31ebf108d12e6196e9', // Transfer(from,to,value)
    SYMBOL: '0x216b05c387bab9ac31918a3e61672f4618601f3c598a2f3f2710f37053e1ea4',   // symbol()
    NAME: '0x361458367e696363fbcc70777d07ebbd2394e89fd0adcaf147faccd1d294d60',     // name()
    DECIMALS: '0x4c4fb1ab068f6039d5780c68dd0fa2f8742cceb3426d19667778ca7f3518a9'  // decimals()
  },
  
  // Explorer URLs
  EXPLORER: {
    VOYAGER: 'https://voyager.online',
    STARKSCAN: 'https://starkscan.co'
  },
  
  // Date range presets (in seconds)
  DATE_RANGES: {
    today: 86400,      // 24 hours
    '7d': 7 * 86400,   // 7 days
    '30d': 30 * 86400, // 30 days
    '90d': 90 * 86400, // 90 days (default)
    all: 0             // No limit
  }
} as const;

// Type definitions
export type DateRange = keyof typeof CONFIG.DATE_RANGES;
export type ExplorerType = keyof typeof CONFIG.EXPLORER;

// Utility functions
export const getExplorerUrl = (
  address: string, 
  type: 'address' | 'tx' = 'address',
  explorer: ExplorerType = 'VOYAGER'
): string => {
  return `${CONFIG.EXPLORER[explorer]}/${type}/${address}`;
};

export const formatAddress = (address: string, length = 4): string => {
  return `${address.slice(0, 6)}...${address.slice(-length)}`;
};

export const validateStarknetAddress = (address: string): boolean => {
  return /^0x[0-9a-fA-F]{63,64}$/.test(address);
};

// Environment validation
export const validateEnvironment = (): { valid: boolean; errors: string[] } => {
  const errors: string[] = [];
  
  if (!validateStarknetAddress(CONFIG.SOURCE_ADDRESS)) {
    errors.push('Invalid SOURCE_ADDRESS format');
  }
  
  if (!validateStarknetAddress(CONFIG.STRK_CONTRACT)) {
    errors.push('Invalid STRK_CONTRACT format');
  }
  
  if (!CONFIG.RPC_URL.startsWith('http')) {
    errors.push('RPC_URL must be a valid HTTP/HTTPS URL');
  }
  
  return {
    valid: errors.length === 0,
    errors
  };
};
