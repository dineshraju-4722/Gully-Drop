import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiClient } from '../api/client';
import { useAuth } from '../hooks/useAuth';
export const WalletContext = createContext(undefined);
export const WalletProvider = ({ children }) => {
    const { token, user } = useAuth();
    const [wallet, setWallet] = useState(null);
    const [ledger, setLedger] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const refreshWallet = async () => {
        if (!token)
            return;
        try {
            setIsLoading(true);
            const [walletRes, ledgerRes] = await Promise.all([
                apiClient.get('/api/wallets/me'),
                apiClient.get('/api/wallets/ledger'),
            ]);
            setWallet(walletRes.data);
            setLedger(ledgerRes.data);
        }
        catch (err) {
            console.warn('Failed to load wallet data:', err);
        }
        finally {
            setIsLoading(false);
        }
    };
    useEffect(() => {
        if (token) {
            refreshWallet();
        }
        else {
            setWallet(null);
            setLedger([]);
        }
    }, [token, user?.id]);
    const topUp = async (amount) => {
        await apiClient.post('/api/wallets/top-up', { amount });
        await refreshWallet();
    };
    return (<WalletContext.Provider value={{
            wallet,
            ledger,
            isLoading,
            refreshWallet,
            topUp,
        }}>
      {children}
    </WalletContext.Provider>);
};
export const useWallet = () => {
    const context = useContext(WalletContext);
    if (!context) {
        throw new Error('useWallet must be used within a WalletProvider');
    }
    return context;
};
