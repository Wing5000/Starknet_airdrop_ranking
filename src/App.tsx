// src/App.tsx
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Search, 
  Download, 
  ExternalLink, 
  Copy, 
  Check, 
  Loader2,
  ArrowUpDown,
  Filter,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RefreshCw
} from 'lucide-react';
import { CONFIG, formatAddress, getExplorerUrl } from './config';
import type { Transfer, RecipientData, SortField, SortOrder } from './types';

const STRKTransferAnalyzer: React.FC = () => {
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [recipients, setRecipients] = useState<Map<string, RecipientData>>(new Map());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedAddress, setCopiedAddress] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<SortField>('transferCount');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(CONFIG.DEFAULT_PAGE_SIZE);
  const [selectedRecipient, setSelectedRecipient] = useState<string | null>(null);
  const [progress, setProgress] = useState({ current: 0, total: 0 });

  // Fetch transfers from Starknet
  const fetchTransfers = useCallback(async () => {
    setLoading(true);
    setError(null);
    setProgress({ current: 0, total: 0 });

    try {
      const allEvents: Transfer[] = [];
      let continuationToken: string | undefined;
      let chunkCount = 0;
      
      do {
        const response = await fetch(CONFIG.RPC_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jsonrpc: '2.0',
            method: 'starknet_getEvents',
            params: {
              filter: {
                from_address: CONFIG.STRK_CONTRACT,
                keys: [[CONFIG.SELECTORS.TRANSFER]],
                chunk_size: CONFIG.CHUNK_SIZE,
                continuation_token: continuationToken
              }
            },
            id: 1
          })
        });

        if (!response.ok) {
          throw new Error(`RPC request failed: ${response.statusText}`);
        }

        const data = await response.json();
        
        if (data.error) {
          throw new Error(data.error.message || 'RPC error occurred');
        }

        const events = data.result?.events || [];
        
        // Process events
        for (const event of events) {
          if (event.data && event.data.length >= 3) {
            const from = event.data[0];
            const to = event.data[1];
            const amountLow = BigInt(event.data[2]);
            const amountHigh = event.data[3] ? BigInt(event.data[3]) : 0n;
            const amount = amountLow + (amountHigh << 128n);

            // Check if transfer is from our source address
            if (from.toLowerCase() === CONFIG.SOURCE_ADDRESS.toLowerCase()) {
              allEvents.push({
                transactionHash: event.transaction_hash,
                recipient: to,
                amount: amount,
                timestamp: event.block_timestamp || Date.now() / 1000,
                blockNumber: event.block_number || 0
              });
            }
          }
        }

        chunkCount++;
        setProgress({ current: chunkCount * CONFIG.CHUNK_SIZE, total: 0 });
        
        continuationToken = data.result?.continuation_token;
        
        // Rate limiting
        if (continuationToken) {
          await new Promise(resolve => setTimeout(resolve, 1000 / CONFIG.MAX_RPS));
        }
        
      } while (continuationToken && chunkCount < 100); // Safety limit

      setTransfers(allEvents);
      processRecipients(allEvents);
      
    } catch (err: any) {
      console.error('Error fetching transfers:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch transfers');
    } finally {
      setLoading(false);
      setProgress({ current: 0, total: 0 });
    }
  }, []);

  // Process transfers into recipient data
  const processRecipients = (transferList: Transfer[]) => {
    const recipientMap = new Map<string, RecipientData>();
    
    for (const transfer of transferList) {
      const existing = recipientMap.get(transfer.recipient) || {
        address: transfer.recipient,
        transferCount: 0,
        totalAmount: 0n,
        lastTransferTimestamp: 0,
        transfers: [] as Transfer[]
      };
      
      existing.transferCount++;
      existing.totalAmount += transfer.amount;
      existing.lastTransferTimestamp = Math.max(
        existing.lastTransferTimestamp, 
        transfer.timestamp
      );
      existing.transfers.push(transfer);
      
      recipientMap.set(transfer.recipient, existing);
    }
    
    setRecipients(recipientMap);
  };

  // Copy address to clipboard
  const copyToClipboard = async (address: string) => {
    try {
      await navigator.clipboard.writeText(address);
      setCopiedAddress(address);
      setTimeout(() => setCopiedAddress(null), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  // Export to CSV
  const exportToCSV = () => {
    const headers = ['Recipient', 'Transfer Count', 'Total Amount (STRK)', 'Last Transfer'];
    const rows = sortedRecipients.map(r => [
      r.address,
      r.transferCount.toString(),
      formatAmount(r.totalAmount),
      new Date(r.lastTransferTimestamp * 1000).toLocaleString()
    ]);
    
    const csv = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `strk_transfers_${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Format amount with decimals
  const formatAmount = (amount: bigint): string => {
    const decimals = 18; // STRK has 18 decimals
    const divisor = 10n ** BigInt(decimals);
    const integerPart = amount / divisor;
    const fractionalPart = amount % divisor;
    
    const fractionalStr = fractionalPart.toString().padStart(decimals, '0');
    const significantFractional = fractionalStr.substring(0, 6);
    
    return `${integerPart.toLocaleString()}.${significantFractional}`;
  };

  // Filtered and sorted recipients
  const sortedRecipients = useMemo(() => {
    let filtered = Array.from(recipients.values());
    
    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(r => 
        r.address.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    // Sort
    filtered.sort((a, b) => {
      let comparison = 0;
      
      switch (sortField) {
        case 'transferCount':
          comparison = a.transferCount - b.transferCount;
          break;
        case 'totalAmount':
          comparison = a.totalAmount > b.totalAmount ? 1 : -1;
          break;
        case 'lastTransferTimestamp':
          comparison = a.lastTransferTimestamp - b.lastTransferTimestamp;
          break;
      }
      
      return sortOrder === 'asc' ? comparison : -comparison;
    });
    
    return filtered;
  }, [recipients, searchTerm, sortField, sortOrder]);

  // Pagination
  const paginatedRecipients = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    return sortedRecipients.slice(start, end);
  }, [sortedRecipients, currentPage, itemsPerPage]);

  const totalPages = Math.ceil(sortedRecipients.length / itemsPerPage);

  // Handle sort change
  const handleSort = (field: SortField) => {
    if (field === sortField) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
    setCurrentPage(1);
  };

  // Initial fetch
  useEffect(() => {
    fetchTransfers();
  }, [fetchTransfers]);

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100">
      {/* Header */}
      <header className="bg-gray-800 border-b border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold text-blue-400">STRK Transfer Analyzer</h1>
              <p className="text-gray-400 mt-2">
                Analyzing transfers from: 
                <code className="ml-2 text-xs bg-gray-700 px-2 py-1 rounded">
                  {formatAddress(CONFIG.SOURCE_ADDRESS)}
                </code>
              </p>
            </div>
            
            <div className="flex gap-2">
              <button
                onClick={fetchTransfers}
                disabled={loading}
                className="btn-primary flex items-center gap-2"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
                Refresh
              </button>
              
              <button
                onClick={exportToCSV}
                disabled={sortedRecipients.length === 0}
                className="btn-secondary flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Export CSV
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="card">
            <h3 className="text-sm font-medium text-gray-400">Total Transfers</h3>
            <p className="text-2xl font-bold mt-2">{transfers.length}</p>
          </div>
          
          <div className="card">
            <h3 className="text-sm font-medium text-gray-400">Unique Recipients</h3>
            <p className="text-2xl font-bold mt-2">{recipients.size}</p>
          </div>
          
          <div className="card">
            <h3 className="text-sm font-medium text-gray-400">Total STRK Sent</h3>
            <p className="text-2xl font-bold mt-2">
              {formatAmount(
                Array.from(recipients.values()).reduce(
                  (sum, r) => sum + r.totalAmount, 
                  0n
                )
              )}
            </p>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 p-4 bg-red-900/20 border border-red-500 rounded-lg flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-red-500" />
            <p className="text-red-400">{error}</p>
          </div>
        )}

        {/* Loading Progress */}
        {loading && progress.current > 0 && (
          <div className="mb-6 p-4 bg-blue-900/20 border border-blue-500 rounded-lg">
            <p className="text-blue-400 mb-2">Fetching transfers...</p>
            <div className="w-full bg-gray-700 rounded-full h-2">
              <div 
                className="bg-blue-500 h-2 rounded-full transition-all"
                style={{ width: `${Math.min((progress.current / 10000) * 100, 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Search and Filters */}
        <div className="card mb-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search by recipient address..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                className="input-field pl-10"
              />
            </div>
            
            <select
              value={itemsPerPage}
              onChange={(e) => {
                setItemsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="input-field w-32"
            >
              {CONFIG.AVAILABLE_PAGE_SIZES.map(size => (
                <option key={size} value={size}>
                  {size} per page
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Recipients Table */}
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-700">
                <tr>
                  <th className="table-header">#</th>
                  <th className="table-header">Recipient</th>
                  <th 
                    className="table-header cursor-pointer hover:bg-gray-600"
                    onClick={() => handleSort('transferCount')}
                  >
                    <div className="flex items-center gap-1">
                      Transfers
                      <ArrowUpDown className="w-4 h-4" />
                    </div>
                  </th>
                  <th 
                    className="table-header cursor-pointer hover:bg-gray-600"
                    onClick={() => handleSort('totalAmount')}
                  >
                    <div className="flex items-center gap-1">
                      Total Amount
                      <ArrowUpDown className="w-4 h-4" />
                    </div>
                  </th>
                  <th 
                    className="table-header cursor-pointer hover:bg-gray-600"
                    onClick={() => handleSort('lastTransferTimestamp')}
                  >
                    <div className="flex items-center gap-1">
                      Last Transfer
                      <ArrowUpDown className="w-4 h-4" />
                    </div>
                  </th>
                  <th className="table-header">Actions</th>
                </tr>
              </thead>
              
              <tbody className="divide-y divide-gray-700">
                {paginatedRecipients.map((recipient, index) => (
                  <tr 
                    key={recipient.address}
                    className="hover:bg-gray-800/50 transition-colors"
                  >
                    <td className="table-cell">
                      {(currentPage - 1) * itemsPerPage + index + 1}
                    </td>
                    
                    <td className="table-cell">
                      <div className="flex items-center gap-2">
                        <code className="text-xs font-mono">
                          {formatAddress(recipient.address, 6)}
                        </code>
                        
                        <button
                          onClick={() => copyToClipboard(recipient.address)}
                          className="p-1 hover:bg-gray-700 rounded"
                        >
                          {copiedAddress === recipient.address ? (
                            <Check className="w-4 h-4 text-green-500" />
                          ) : (
                            <Copy className="w-4 h-4 text-gray-400" />
                          )}
                        </button>
                      </div>
                    </td>
                    
                    <td className="table-cell">
                      <span className="font-medium">{recipient.transferCount}</span>
                    </td>
                    
                    <td className="table-cell">
                      <span className="font-mono text-sm">
                        {formatAmount(recipient.totalAmount)} STRK
                      </span>
                    </td>
                    
                    <td className="table-cell">
                      <span className="text-sm">
                        {new Date(recipient.lastTransferTimestamp * 1000).toLocaleString()}
                      </span>
                    </td>
                    
                    <td className="table-cell">
                      <div className="flex gap-2">
                        <a
                          href={getExplorerUrl(recipient.address)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1 hover:bg-gray-700 rounded"
                        >
                          <ExternalLink className="w-4 h-4 text-blue-400" />
                        </a>
                        
                        <button
                          onClick={() => setSelectedRecipient(
                            selectedRecipient === recipient.address ? null : recipient.address
                          )}
                          className="p-1 hover:bg-gray-700 rounded"
                        >
                          <Filter className="w-4 h-4 text-gray-400" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* No Results */}
          {sortedRecipients.length === 0 && !loading && (
            <div className="text-center py-12 text-gray-400">
              <p>No transfers found</p>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-6 flex justify-between items-center">
              <p className="text-sm text-gray-400">
                Showing {((currentPage - 1) * itemsPerPage) + 1} to{' '}
                {Math.min(currentPage * itemsPerPage, sortedRecipients.length)} of{' '}
                {sortedRecipients.length} recipients
              </p>
              
              <div className="flex gap-2">
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="p-2 hover:bg-gray-700 rounded disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                
                <span className="px-3 py-2">
                  Page {currentPage} of {totalPages}
                </span>
                
                <button
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="p-2 hover:bg-gray-700 rounded disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Transfer Details Modal */}
        {selectedRecipient && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-gray-800 rounded-lg max-w-4xl w-full max-h-[80vh] overflow-auto">
              <div className="p-6 border-b border-gray-700">
                <h3 className="text-xl font-bold">Transfer Details</h3>
                <p className="text-gray-400 mt-1">
                  Recipient: {formatAddress(selectedRecipient, 8)}
                </p>
              </div>
              
              <div className="p-6">
                <table className="w-full">
                  <thead className="bg-gray-700">
                    <tr>
                      <th className="table-header">Transaction</th>
                      <th className="table-header">Amount</th>
                      <th className="table-header">Block</th>
                      <th className="table-header">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-700">
                    {recipients.get(selectedRecipient)?.transfers.map(t => (
                      <tr key={t.transactionHash}>
                        <td className="table-cell">
                          <a
                            href={getExplorerUrl(t.transactionHash, 'tx')}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-400 hover:underline flex items-center gap-1"
                          >
                            {formatAddress(t.transactionHash, 6)}
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </td>
                        <td className="table-cell font-mono text-sm">
                          {formatAmount(t.amount)}
                        </td>
                        <td className="table-cell">
                          {t.blockNumber}
                        </td>
                        <td className="table-cell text-sm">
                          {new Date(t.timestamp * 1000).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              
              <div className="p-6 border-t border-gray-700">
                <button
                  onClick={() => setSelectedRecipient(null)}
                  className="btn-primary"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default STRKTransferAnalyzer;
