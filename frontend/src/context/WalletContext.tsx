import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { WalletDto, WalletLedgerDto } from '../types';
import { apiClient } from '../api/client';
import { useAuth } from '../hooks/useAuth';

interface WalletContextType {
  wallet: WalletDto | null;
  ledger: WalletLedgerDto[];
  isLoading: boolean;
  refreshWallet: () => Promise<void>;
  topUp: (amount: number) => Promise<void>;
}

export const WalletContext = createContext<WalletContextType | undefined>(undefined);

export const WalletProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { token, user } = useAuth();
  const [wallet, setWallet] = useState<WalletDto | null>(null);
  const [ledger, setLedger] = useState<WalletLedgerDto[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const refreshWallet = async () => {
    if (!token) return;
    try {
      setIsLoading(true);
      const [walletRes, ledgerRes] = await Promise.all([
        apiClient.get<WalletDto>('/api/wallets/me'),
        apiClient.get<WalletLedgerDto[]>('/api/wallets/ledger'),
      ]);
      setWallet(walletRes.data);
      setLedger(ledgerRes.data);
    } catch (err) {
      console.warn('Failed to load wallet data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      refreshWallet();
    } else {
      setWallet(null);
      setLedger([]);
    }
  }, [token, user?.id]);

  const topUp = async (amount: number) => {
    await apiClient.post<WalletDto>('/api/wallets/top-up', { amount });
    await refreshWallet();
  };

  return (
    <WalletContext.Provider
      value={{
        wallet,
        ledger,
        isLoading,
        refreshWallet,
        topUp,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
};

export const useWallet = () => {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error('useWallet must be used within a WalletProvider');
  }
  return context;
};
